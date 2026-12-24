import { DurableObject } from "cloudflare:workers";

export const KINDS = ["visit", "device", "cart", "whatsapp"] as const;
export type Kind = (typeof KINDS)[number];

export type Day = { day: string; visitors: number } & Record<Kind, number>;
export type Report = {
  days: Day[];
  devices: { id: string; views: number; carts: number }[];
};

const MAX_PER_VISITOR = 1000; // events per day; phones behind one mobile network can share an address
const MAX_ITEMS = 300; // distinct devices per day, so junk ids can't fill the table

/** Calendar day in Tripoli, `back` days ago, as YYYY-MM-DD. */
export function tripoliDay(now: number, back = 0): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tripoli",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now - back * 86_400_000);
}

export class Counter extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS counts (
        day TEXT, kind TEXT, item TEXT, n INTEGER NOT NULL, PRIMARY KEY (day, kind, item)
      ) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS visitors (
        hash TEXT PRIMARY KEY, n INTEGER NOT NULL
      ) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS salt (day TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
  }

  async hit(kind: Kind, item: string, visitor: string): Promise<void> {
    const day = tripoliDay(Date.now());
    const data = new TextEncoder().encode(`${this.salt(day)}|${visitor}`);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data)).toHex();

    const seen = this.sql
      .exec<{ n: number }>(
        "INSERT INTO visitors VALUES (?, 1) ON CONFLICT DO UPDATE SET n = n + 1 RETURNING n",
        hash,
      )
      .one().n;
    if (seen > MAX_PER_VISITOR) return;
    if (seen === 1) this.add(day, "visitors", "");
    if (item && !this.roomFor(day, kind, item)) return;
    this.add(day, kind, item);
  }

  report(days: number): Report {
    const now = Date.now();
    const list = Array.from({ length: days }, (_, i) => tripoliDay(now, days - 1 - i));
    const byDay = new Map<string, Day>(
      list.map((day) => [day, { day, visitors: 0, visit: 0, device: 0, cart: 0, whatsapp: 0 }]),
    );
    const totals = this.sql.exec<{ day: string; kind: Kind | "visitors"; n: number }>(
      "SELECT day, kind, SUM(n) AS n FROM counts WHERE day >= ? GROUP BY day, kind",
      list[0]!,
    );
    for (const row of totals) {
      const day = byDay.get(row.day);
      if (day) day[row.kind] = row.n;
    }
    const devices = this.sql
      .exec<{ id: string; views: number; carts: number }>(
        `SELECT item AS id,
                SUM(CASE WHEN kind = 'device' THEN n ELSE 0 END) AS views,
                SUM(CASE WHEN kind = 'cart' THEN n ELSE 0 END) AS carts
         FROM counts WHERE day >= ? AND item != ''
         GROUP BY item ORDER BY views DESC, carts DESC`,
        list[0]!,
      )
      .toArray();
    return { days: [...byDay.values()], devices };
  }

  private add(day: string, kind: string, item: string): void {
    this.sql.exec(
      "INSERT INTO counts VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1",
      day,
      kind,
      item,
    );
  }

  private roomFor(day: string, kind: string, item: string): boolean {
    const row = this.sql
      .exec<{ total: number; known: number }>(
        "SELECT COUNT(*) AS total, COALESCE(SUM(item = ?), 0) AS known FROM counts WHERE day = ? AND kind = ?",
        item,
        day,
        kind,
      )
      .one();
    return row.known > 0 || row.total < MAX_ITEMS;
  }

  /** A new random salt each day; yesterday's salt and hashes are dropped with it. */
  private salt(day: string): string {
    const row = this.sql
      .exec<{ value: string }>("SELECT value FROM salt WHERE day = ?", day)
      .toArray()[0];
    if (row) return row.value;
    const value = crypto.randomUUID();
    this.sql.exec("DELETE FROM visitors");
    this.sql.exec("DELETE FROM salt");
    this.sql.exec("INSERT INTO salt VALUES (?, ?)", day, value);
    return value;
  }
}
