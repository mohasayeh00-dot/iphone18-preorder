import Anthropic from "@anthropic-ai/sdk";
import { DurableObject } from "cloudflare:workers";
import { generateReply, NoReplyError, type Handoff, type Reply, type Turn } from "./claude";
import { SHOP } from "./shop";
import { send, showTyping, type Address, type IncomingMessage, type Outgoing } from "./whatsapp";

const DAY = 24 * 60 * 60 * 1000;
/** People split one thought over several messages; wait and answer them together. */
const DEBOUNCE_MS = 3_000;
const HISTORY_TURNS = 30;
const RETENTION_MS = 30 * DAY;
/** WhatsApp can redeliver a webhook for days, so remember message IDs for longer. */
const SEEN_MS = 8 * DAY;
/** Cap on Claude spend from any one customer. */
export const DAILY_LIMIT = 80;
/** Failed runs before giving up. The platform retries an alarm at most 6 times. */
const MAX_RETRIES = 4;

const LIMIT_TEXT = `وصلتنا رسائل واجدة منك اليوم 🙏 للمساعدة السريعة اتصل بينا على ${SHOP.phone}`;
const ERROR_TEXT = `نعتذروا منك، صار عندنا خلل تقني. تقدر تتصل بينا على ${SHOP.phone}`;

/** One instance per customer: their history, pending messages and unsent replies. */
export class Conversation extends DurableObject<Env> {
  private readonly sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS seen (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS inbox (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, address TEXT NOT NULL, text TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS turns (seq INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, content TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS outbox (seq INTEGER PRIMARY KEY AUTOINCREMENT, message TEXT NOT NULL);
    `);
  }

  async receive(message: IncomingMessage): Promise<void> {
    const now = Date.now();
    const isNew =
      this.sql.exec("INSERT OR IGNORE INTO seen (id, at) VALUES (?, ?)", message.id, now)
        .rowsWritten > 0;
    if (!isNew) return;

    const { today } = this.sql
      .exec<{ today: number }>("SELECT COUNT(*) AS today FROM seen WHERE at > ?", now - DAY)
      .one();
    if (today > DAILY_LIMIT + 1) return;
    if (today === DAILY_LIMIT + 1) {
      this.queue({ type: "text", to: message.from, body: LIMIT_TEXT });
    } else {
      this.sql.exec(
        "INSERT INTO inbox (id, address, text) VALUES (?, ?, ?)",
        message.id,
        JSON.stringify(message.from),
        message.text,
      );
    }
    await this.ctx.storage.setAlarm(now + DEBOUNCE_MS);
  }

  override async alarm(info?: AlarmInvocationInfo): Promise<void> {
    const lastTry = (info?.retryCount ?? 0) >= MAX_RETRIES;
    await this.answerInbox(lastTry);
    await this.flushOutbox(lastTry);
    this.prune();
    if ((await this.ctx.storage.getAlarm()) === null && this.hasData()) {
      await this.ctx.storage.setAlarm(Date.now() + RETENTION_MS);
    }
  }

  private async answerInbox(lastTry: boolean): Promise<void> {
    const pending = this.sql
      .exec<{ seq: number; id: string; address: string; text: string }>(
        "SELECT seq, id, address, text FROM inbox ORDER BY seq",
      )
      .toArray();
    const last = pending.at(-1);
    if (!last) return;

    await showTyping(this.env, last.id).catch((error) => logError("typing_failed", error));

    const customer: Address = JSON.parse(last.address);
    const question = pending.map((m) => m.text).join("\n");
    let reply: Reply;
    try {
      reply = await generateReply(this.env, [
        ...this.history(),
        { role: "user", content: question },
      ]);
    } catch (error) {
      logError("claude_failed", error);
      if (!lastTry && isRetryable(error)) throw error;
      reply = {
        text: ERROR_TEXT,
        handoffs: [{ summary: `البوت ما قدرش يرد على الزبون. رسالته: ${question}` }],
      };
    }

    // All or nothing: after this, a retry only resends what is still in the outbox.
    this.ctx.storage.transactionSync(() => {
      const now = Date.now();
      this.addTurn("user", question, now);
      this.addTurn("assistant", reply.text, now);
      // Messages that arrived while Claude was writing stay for the next alarm.
      this.sql.exec("DELETE FROM inbox WHERE seq <= ?", last.seq);
      this.queue({ type: "text", to: customer, body: reply.text });
      if (this.env.STAFF_PHONE) {
        for (const handoff of reply.handoffs) this.queue(this.staffAlert(handoff, customer));
      }
    });
  }

  private async flushOutbox(lastTry: boolean): Promise<void> {
    const rows = this.sql
      .exec<{ seq: number; message: string }>("SELECT seq, message FROM outbox ORDER BY seq")
      .toArray();
    let failure: unknown;
    for (const { seq, message } of rows) {
      try {
        await send(this.env, JSON.parse(message) as Outgoing);
      } catch (error) {
        logError("send_failed", error);
        if (!lastTry) {
          failure = error;
          continue; // a failed staff alert must not hold up the customer, or vice versa
        }
      }
      this.sql.exec("DELETE FROM outbox WHERE seq = ?", seq);
    }
    if (failure) throw failure;
  }

  private history(): Turn[] {
    const rows = this.sql
      .exec<{ role: Turn["role"]; content: string }>(
        "SELECT role, content FROM turns WHERE at > ? ORDER BY seq DESC LIMIT ?",
        Date.now() - RETENTION_MS,
        HISTORY_TURNS,
      )
      .toArray();
    return rows.reverse();
  }

  private addTurn(role: Turn["role"], content: string, at: number): void {
    this.sql.exec("INSERT INTO turns (role, content, at) VALUES (?, ?, ?)", role, content, at);
  }

  private queue(message: Outgoing): void {
    this.sql.exec("INSERT INTO outbox (message) VALUES (?)", JSON.stringify(message));
  }

  private staffAlert(handoff: Handoff, customer: Address): Outgoing {
    const to = { phone: this.env.STAFF_PHONE };
    const parts = [
      handoff.summary,
      handoff.city && `المدينة: ${handoff.city}`,
      customer.phone
        ? `الزبون: https://wa.me/${customer.phone}`
        : "رقم الزبون مخفي (يستعمل اسم مستخدم في واتساب)",
    ].filter(Boolean);
    const name: string = this.env.STAFF_TEMPLATE;
    if (name) {
      // Template variables can't contain line breaks and are limited to 1024 characters.
      // The customer link goes first so that trimming never removes it.
      const variable = parts.reverse().join(" | ").replace(/\s+/g, " ").slice(0, 900);
      return { type: "template", to, name, language: this.env.STAFF_TEMPLATE_LANG, variable };
    }
    return { type: "text", to, body: `🔔 زبون يحتاجك\n${parts.join("\n")}` };
  }

  private prune(): void {
    const now = Date.now();
    this.sql.exec("DELETE FROM turns WHERE at <= ?", now - RETENTION_MS);
    this.sql.exec("DELETE FROM seen WHERE at <= ?", now - SEEN_MS);
  }

  private hasData(): boolean {
    return (
      this.sql
        .exec<{ n: number }>("SELECT (SELECT COUNT(*) FROM turns) + (SELECT COUNT(*) FROM seen) AS n")
        .one().n > 0
    );
  }
}

function isRetryable(error: unknown): boolean {
  if (error instanceof NoReplyError) return false;
  if (error instanceof Anthropic.APIConnectionError) return true;
  if (error instanceof Anthropic.APIError) {
    const status: number | undefined = error.status;
    return status === undefined || status === 408 || status === 429 || status >= 500;
  }
  return true;
}

function logError(event: string, error: unknown): void {
  console.error(
    JSON.stringify({ event, error: error instanceof Error ? error.message : String(error) }),
  );
}
