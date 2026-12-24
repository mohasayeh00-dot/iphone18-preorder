import { runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DAILY_LIMIT, type Conversation } from "../src/conversation";

type Json = Record<string, any>;

let claude: Json[] = [];
let whatsapp: Json[] = [];
let claudeReplies: Array<() => Response> = [];
let failSendsTo: string | null = null;

const text = (body: string, stop = "end_turn") => () => claudeMessage([{ type: "text", text: body }], stop);
const claudeMessage = (content: Json[], stop_reason: string) =>
  Response.json({
    id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6",
    content, stop_reason, stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  });
const apiError = (status: number) => () =>
  Response.json(
    { type: "error", error: { type: "api_error", message: "x" } },
    { status, headers: { "x-should-retry": "false" } },
  );

beforeEach(() => {
  claude = [];
  whatsapp = [];
  claudeReplies = [];
  failSendsTo = null;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const request = new Request(input as RequestInfo, init as RequestInit);
    const body = (await request.json()) as Json;
    if (request.url.startsWith("https://api.anthropic.com/")) {
      claude.push(body);
      return claudeReplies.shift()!();
    }
    expect(request.url).toBe("https://graph.facebook.com/v26.0/111/messages");
    if (failSendsTo && body.to === failSendsTo) return new Response("down", { status: 500 });
    whatsapp.push(body);
    return Response.json({});
  });
});
afterEach(() => vi.restoreAllMocks());

const sent = () => whatsapp.filter((m) => m.type).map((m) => ({ to: m.to ?? m.recipient, body: m.text.body as string }));
const stub = (name: string) => env.CONVERSATIONS.getByName(name) as DurableObjectStub<Conversation>;

async function webhook(message: Json, { secret = "test-secret", phoneId = "111" } = {}) {
  const body = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{ id: "1", changes: [{ field: "messages", value: { metadata: { phone_number_id: phoneId }, messages: [message] } }] }],
  });
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  return exports.default.fetch("https://bot.test/webhook", {
    method: "POST", body, headers: { "x-hub-signature-256": `sha256=${hex}` },
  });
}
const textMessage = (id: string, from: string, body: string) => ({ id, from, type: "text", text: { body } });

describe("webhook", () => {
  it("answers Meta's verification only with the right token", async () => {
    const url = (t: string) => `https://bot.test/webhook?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=42`;
    expect(await (await exports.default.fetch(url("test-verify"))).text()).toBe("42");
    expect((await exports.default.fetch(url("wrong"))).status).toBe(403);
  });

  it("rejects a bad signature and ignores other phone numbers", async () => {
    expect((await webhook(textMessage("a", "sig", "hi"), { secret: "wrong" })).status).toBe(401);
    expect((await webhook(textMessage("a", "sig", "hi"), { phoneId: "999" })).status).toBe(200);
    expect(await runDurableObjectAlarm(stub("sig"))).toBe(false);
  });
});

describe("conversation", () => {
  it("joins quick messages, ignores redeliveries, and remembers history", async () => {
    await webhook(textMessage("m1", "c1", "سلام"));
    await webhook(textMessage("m2", "c1", "بكم 13؟"));
    await webhook(textMessage("m2", "c1", "بكم 13؟"));
    claudeReplies = [text("أهلا بيك")];
    await runDurableObjectAlarm(stub("c1"));
    expect(claude[0]!.messages).toEqual([{ role: "user", content: "سلام\nبكم 13؟" }]);
    expect(sent()).toEqual([{ to: "c1", body: "أهلا بيك" }]);

    await webhook(textMessage("m3", "c1", "وين مكانكم"));
    claudeReplies = [text("بن عاشور")];
    await runDurableObjectAlarm(stub("c1"));
    expect(claude[1]!.messages.map((m: Json) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(claude[1]!.system).toBe(claude[0]!.system);
  });

  it("alerts staff through the tool", async () => {
    await webhook(textMessage("m1", "c2", "نبي نشري 14 برو، مصراتة"));
    claudeReplies = [
      () => claudeMessage([{ type: "tool_use", id: "t1", name: "notify_staff", input: { summary: "يبي 14 برو", city: "مصراتة" } }], "tool_use"),
      text("الموظف بيتواصل معاك"),
    ];
    await runDurableObjectAlarm(stub("c2"));
    const [customer, staff] = sent();
    expect(customer).toEqual({ to: "c2", body: "الموظف بيتواصل معاك" });
    expect(staff!.to).toBe("218900000000");
    expect(staff!.body).toContain("يبي 14 برو");
    expect(staff!.body).toContain("https://wa.me/c2");
  });

  it("replies to a customer whose number is hidden", async () => {
    await webhook({ id: "m1", from_user_id: "LY.123", type: "audio", audio: { id: "x" } });
    claudeReplies = [text("اكتبلي")];
    await runDurableObjectAlarm(stub("LY.123"));
    expect(claude[0]!.messages[0].content).toBe("[رسالة صوتية]");
    expect(whatsapp.at(-1)).toMatchObject({ recipient: "LY.123", text: { body: "اكتبلي" } });
  });

  it("retries a failed send without asking Claude again or repeating what went out", async () => {
    await webhook(textMessage("m1", "c3", "نبي نشري"));
    claudeReplies = [
      () => claudeMessage([{ type: "tool_use", id: "t1", name: "notify_staff", input: { summary: "شراء" } }], "tool_use"),
      text("تمام"),
    ];
    failSendsTo = "218900000000";
    await runInDurableObject(stub("c3"), (o) => expect(o.alarm()).rejects.toThrow("WhatsApp API 500"));
    failSendsTo = null;
    await runInDurableObject(stub("c3"), (o) => o.alarm({ isRetry: true, retryCount: 1 } as AlarmInvocationInfo));
    expect(claude).toHaveLength(2);
    expect(sent().map((m) => m.to)).toEqual(["c3", "218900000000"]);
  });

  it("retries temporary Claude errors, then apologises and tells staff", async () => {
    await webhook(textMessage("m1", "c4", "سلام"));
    claudeReplies = [apiError(500), apiError(500)];
    await runInDurableObject(stub("c4"), (o) => expect(o.alarm()).rejects.toThrow());
    expect(sent()).toEqual([]);
    await runInDurableObject(stub("c4"), (o) => o.alarm({ isRetry: true, retryCount: 4 } as AlarmInvocationInfo));
    expect(sent().map((m) => m.to)).toEqual(["c4", "218900000000"]);
    expect(sent()[0]!.body).toContain("0912001103");
  });

  it("does not retry a refusal", async () => {
    await webhook(textMessage("m1", "c5", "x"));
    claudeReplies = [() => claudeMessage([], "refusal")];
    await runDurableObjectAlarm(stub("c5"));
    expect(claude).toHaveLength(1);
    expect(sent()[0]!.body).toContain("خلل");
  });

  it("stops calling Claude past the daily limit and says so once", async () => {
    const message = (i: number) => ({ id: `m${i}`, from: { phone: "c6" }, text: "x" });
    for (let i = 0; i < DAILY_LIMIT; i++) await stub("c6").receive(message(i));
    claudeReplies = [text("ok")];
    await runDurableObjectAlarm(stub("c6"));
    await stub("c6").receive(message(1000));
    await stub("c6").receive(message(1001));
    await runDurableObjectAlarm(stub("c6"));
    expect(claude).toHaveLength(1);
    expect(sent()).toHaveLength(2);
  });

  it("deletes everything after the retention period", async () => {
    await webhook(textMessage("m1", "c7", "سلام"));
    claudeReplies = [text("أهلا")];
    await runDurableObjectAlarm(stub("c7"));
    await runInDurableObject(stub("c7"), async (o, state) => {
      const now = Date.now();
      vi.spyOn(Date, "now").mockReturnValue(now + 31 * 24 * 60 * 60 * 1000);
      await state.storage.deleteAlarm();
      await o.alarm();
      expect(state.storage.sql.exec("SELECT COUNT(*) n FROM turns").one().n).toBe(0);
      expect(await state.storage.getAlarm()).toBeNull();
    });
  });
});
