import { runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Report } from "../src/counter";

const PHONE = "Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile";
let ip = 0;
beforeEach(() => void ip++);

const hit = (body: unknown, headers: Record<string, string> = {}) =>
  exports.default.fetch("https://shop.test/api/hit", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { Origin: "https://shop.test", "User-Agent": PHONE, "CF-Connecting-IP": `10.0.0.${ip}`, ...headers },
  });
const stats = (password = "test-password", query = "") =>
  exports.default.fetch(`https://shop.test/api/stats${query}`, {
    headers: { Authorization: `Bearer ${password}`, "CF-Connecting-IP": `10.0.1.${ip}` },
  });
const report = async (query = "") => (await (await stats(undefined, query)).json()) as Report;
const today = async () => (await report()).days.at(-1)!;

// Storage carries over between tests, so each one starts from an empty counter.
beforeEach(() =>
  runInDurableObject(env.COUNTER.getByName("store"), (_, state) => {
    for (const table of ["counts", "visitors", "salt"]) state.storage.sql.exec(`DELETE FROM ${table}`);
  }),
);
afterEach(() => vi.useRealTimers());

describe("counting", () => {
  it("counts visits, device views, cart adds and WhatsApp clicks", async () => {
    await hit({ kind: "visit" });
    await hit({ kind: "device", item: "iphone-13" });
    await hit({ kind: "device", item: "iphone-13" });
    await hit({ kind: "device", item: "ipad-11" });
    await hit({ kind: "cart", item: "iphone-13" });
    expect((await hit({ kind: "whatsapp" })).status).toBe(204);
    const r = await report();
    expect(r.days).toHaveLength(30);
    expect(r.days.at(-1)).toMatchObject({ visit: 1, visitors: 1, device: 3, cart: 1, whatsapp: 1 });
    expect(r.devices).toEqual([
      { id: "iphone-13", views: 2, carts: 1 },
      { id: "ipad-11", views: 1, carts: 0 },
    ]);
  });

  it("tells visitors apart without storing their address", async () => {
    await hit({ kind: "visit" });
    await hit({ kind: "visit" });
    await hit({ kind: "visit" }, { "CF-Connecting-IP": "10.9.9.9" });
    expect(await today()).toMatchObject({ visit: 3, visitors: 2 });
    await runInDurableObject(env.COUNTER.getByName("store"), (_, state) => {
      expect(JSON.stringify(state.storage.sql.exec("SELECT * FROM visitors").toArray())).not.toContain("10.9.9.9");
    });
  });

  it("starts a new day at midnight in Tripoli and keeps the old one", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-24T21:30:00Z") }); // 23:30
    await hit({ kind: "visit" });
    vi.setSystemTime(new Date("2026-12-24T22:30:00Z")); // 00:30 next day
    await hit({ kind: "visit" });
    const { days } = await report("?days=7");
    expect(days).toHaveLength(7);
    expect(days.slice(-2)).toMatchObject([
      { day: "2026-12-24", visit: 1, visitors: 1 },
      { day: "2026-12-25", visit: 1, visitors: 1 },
    ]);
  });

  it("ignores bots, other sites and malformed events", async () => {
    await hit({ kind: "visit" }, { "User-Agent": "Googlebot/2.1" });
    expect((await hit({ kind: "visit" }, { Origin: "https://evil.test" })).status).toBe(403);
    for (const bad of ["{", "null", { kind: "x" }, { kind: "device" }, { kind: "device", item: "<b>" }]) {
      expect((await hit(bad)).status).toBe(400);
    }
    expect(await today()).toMatchObject({ visit: 0, visitors: 0, device: 0 });
  });

  it("limits a flood from one address", async () => {
    let last = 0;
    for (let i = 0; i < 130; i++) last = (await hit({ kind: "visit" })).status;
    expect(last).toBe(429);
    expect((await today()).visit).toBeLessThanOrEqual(120);
  });
});

describe("stats access", () => {
  it("needs the password", async () => {
    expect((await stats("wrong")).status).toBe(401);
    expect((await stats("")).status).toBe(401);
    expect((await stats("%")).status).toBe(401);
    expect((await stats()).status).toBe(200);
  });

  it("slows down guessing", async () => {
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await stats("wrong")).status;
    expect(last).toBe(429);
  });
});
