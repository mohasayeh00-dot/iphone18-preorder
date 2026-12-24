import { KINDS, type Kind } from "./counter";

export { Counter } from "./counter";

const BOT = /bot|crawl|spider|slurp|preview|headless|facebookexternalhit|whatsapp\//i;
const ITEM = /^[a-z0-9-]{1,60}$/;
const RANGES = [7, 30, 90];

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/hit" && request.method === "POST") return hit(request, env);
    if (pathname === "/api/stats" && request.method === "GET") return stats(request, env);
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

async function hit(request: Request, env: Env): Promise<Response> {
  const done = new Response(null, { status: 204 });
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return new Response("Forbidden", { status: 403 });
  }
  const agent = request.headers.get("User-Agent") ?? "";
  if (!agent || BOT.test(agent)) return done;

  const ip = request.headers.get("CF-Connecting-IP") ?? "";
  if (!(await env.HIT_LIMIT.limit({ key: ip })).success) {
    return new Response("Too many requests", { status: 429 });
  }
  if (Number(request.headers.get("Content-Length") ?? 0) > 500) {
    return new Response("Too large", { status: 413 });
  }
  const event = parse(await request.text());
  if (!event) return new Response("Bad request", { status: 400 });

  await env.COUNTER.getByName("store").hit(event.kind, event.item, `${ip}|${agent}`);
  return done;
}

function parse(body: string): { kind: Kind; item: string } | null {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const { kind, item } = data as { kind?: unknown; item?: unknown };
  if (!KINDS.includes(kind as Kind)) return null;
  if (kind === "device" || kind === "cart") {
    return typeof item === "string" && ITEM.test(item) ? { kind, item } : null;
  }
  return { kind: kind as Kind, item: "" };
}

async function stats(request: Request, env: Env): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const ip = request.headers.get("CF-Connecting-IP") ?? "";
  if (!(await env.LOGIN_LIMIT.limit({ key: ip })).success) {
    return Response.json({ error: "slow_down" }, { status: 429, headers });
  }
  const given = decode((request.headers.get("Authorization") ?? "").replace(/^Bearer /, ""));
  if (!env.STATS_PASSWORD || !(await same(given, env.STATS_PASSWORD))) {
    return Response.json({ error: "password" }, { status: 401, headers });
  }
  const asked = Number(new URL(request.url).searchParams.get("days"));
  const days = RANGES.includes(asked) ? asked : 30;
  return Response.json(await env.COUNTER.getByName("store").report(days), { headers });
}

/** The page percent-encodes the password, since headers can't carry Arabic. */
function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

/** Hash both sides so the comparison is constant-time whatever the lengths. */
async function same(a: string, b: string): Promise<boolean> {
  const digest = (s: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return crypto.subtle.timingSafeEqual(x, y);
}
