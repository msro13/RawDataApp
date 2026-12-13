// The Daily Challenge's ranking, the server's half (server/ranking/
// daily.ts): each pilot's best of the day, the softest first, a board a
// day; a best taken for today and yesterday only; gone with the account.
//
// Run with: npm run test:server
//
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import type { AuthConfig } from "../auth/handlers";
import type { Db } from "../db";
import { DAILY_PREFIX, dayOfPath, flownOn, handleDaily } from "../ranking/daily";
import type { RankingBoard, RankingEntry } from "../ranking/handlers";
import worker from "../worker/index";
import { clerkKeys, d1Over, fakeClerk, ISSUER, req, signToken, sqlite, type ClerkKeys } from "./fixtures";

let clerk: ClerkKeys;
before(async () => {
  clerk = await clerkKeys();
});

// The server's clock: a millisecond on at each call, from the real now
// (the session tokens are signed by the real clock).
function clock(start = Date.now()) {
  let t = start;
  return () => new Date((t += 1));
}
const config = (now = clock()): AuthConfig => ({ issuer: ISSUER, secretKey: "sk_test_x", keys: clerk.keys, fetch: fakeClerk().fetchFn, now });
const token = (sub: string) => signToken(clerk.signing, { sub });
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
// A landing flown at noon (UTC) on a day.
const at = (day: string) => ({ landedAt: `${day}T12:00:00.000Z` });

async function call(db: Db, cfg: AuthConfig, r: Request) {
  const res = await handleDaily(r, db, cfg);
  assert.ok(res, "handled");
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

let n = 0;
const best = (name: string, g: number, extra: Record<string, unknown> = {}) => ({
  name,
  g,
  score: 88,
  landedAt: new Date().toISOString(),
  clientId: `d${++n}`,
  appVersion: "3.2",
  ...extra,
});
const send = async (db: Db, cfg: AuthConfig, user: string, day: string, body: Record<string, unknown>) =>
  call(db, cfg, req("POST", `${DAILY_PREFIX}${day}`, await token(user), body));
const look = async (db: Db, cfg: AuthConfig, day: string, user?: string) =>
  (await call(db, cfg, req("GET", `${DAILY_PREFIX}${day}`, user ? await token(user) : undefined))).body as unknown as RankingBoard;
const names = (b: RankingBoard) => b.entries.map((e) => `${e.position}. ${e.name} ${e.g.toFixed(2)}`);

describe("the Daily Challenge's ranking", () => {
  it("ranks each pilot's best of the day, the softest first, a board a day", async () => {
    const { db } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_a", today(), best("Ada", 1.12));
    await send(db, cfg, "user_b", today(), best("Bea", 1.05));
    const better = await send(db, cfg, "user_a", today(), best("Ada", 1.03));
    assert.equal(better.body.improved, true);
    assert.equal((better.body.me as RankingEntry).position, 1);
    const worse = await send(db, cfg, "user_a", today(), best("Ada", 1.4));
    assert.equal(worse.body.improved, false);
    assert.deepEqual(names(await look(db, cfg, today())), ["1. Ada 1.03", "2. Bea 1.05"]);
    // Yesterday's board is its own.
    await send(db, cfg, "user_b", yesterday(), best("Bea", 1.2, at(yesterday())));
    assert.deepEqual(names(await look(db, cfg, yesterday())), ["1. Bea 1.20"]);
    const mine = await look(db, cfg, today(), "user_b");
    assert.deepEqual([mine.me?.position, mine.total], [2, 2]);
  });

  it("takes a best for today and yesterday only", async () => {
    const { db } = sqlite();
    const cfg = config();
    const old = await send(db, cfg, "user_a", daysAgo(2), best("Ada", 1.1, at(daysAgo(2))));
    assert.deepEqual([old.status, old.body.error], [409, "day_closed"]);
    const ahead = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    assert.equal((await send(db, cfg, "user_a", ahead, best("Ada", 1.1))).status, 409);
    assert.equal((await send(db, cfg, "user_a", yesterday(), best("Ada", 1.1, at(yesterday())))).status, 200);
    // Anyone may look at any day.
    assert.equal((await look(db, cfg, daysAgo(30))).total, 0);
  });

  it("takes only a landing flown on that day, or landed just after its midnight", async () => {
    const { db } = sqlite();
    const cfg = config();
    // An older landing sent for today's board: refused.
    const stale = await send(db, cfg, "user_a", today(), best("Ada", 1.05, at(daysAgo(3))));
    assert.deepEqual([stale.status, stale.body.error], [409, "wrong_day"]);
    // The day before yesterday's landing sent for yesterday's board: refused.
    const early = await send(db, cfg, "user_a", yesterday(), best("Ada", 1.05, at(daysAgo(2))));
    assert.deepEqual([early.status, early.body.error], [409, "wrong_day"]);
    assert.equal((await look(db, cfg, today())).total, 0);
    assert.equal((await look(db, cfg, yesterday())).total, 0);
    // The rule's edges: that day, and up to an hour past its midnight.
    assert.equal(flownOn("2026-12-13", "2026-12-13T00:00:00.000Z"), true);
    assert.equal(flownOn("2026-12-13", "2026-12-13T23:59:59.000Z"), true);
    assert.equal(flownOn("2026-12-13", "2026-12-14T00:40:00.000Z"), true);
    assert.equal(flownOn("2026-12-13", "2026-12-14T01:00:00.000Z"), false);
    assert.equal(flownOn("2026-12-13", "2026-12-12T23:59:59.000Z"), false);
  });

  it("ranks a landing for one account only, and checks what it is sent", async () => {
    const { db } = sqlite();
    const cfg = config();
    const landing = best("Pilot", 1.24);
    assert.equal((await send(db, cfg, "user_a", today(), landing)).status, 200);
    const again = await send(db, cfg, "user_b", today(), landing);
    assert.deepEqual([again.status, again.body.error], [409, "landing_ranked"]);
    for (const bad of [best("Ada", 0.8), best("A", 1.1), best("Ada", 1.1, { clientId: "a b" })]) {
      assert.equal((await send(db, cfg, "user_c", today(), bad)).status, 400, JSON.stringify(bad));
    }
    const none = await call(db, cfg, req("POST", `${DAILY_PREFIX}${today()}`, undefined, best("Ada", 1.1)));
    assert.equal(none.status, 401);
  });

  it("answers only real days", async () => {
    const { db } = sqlite();
    const cfg = config();
    assert.equal(dayOfPath(`${DAILY_PREFIX}2026-12-13`), "2026-12-13");
    assert.equal(dayOfPath(`${DAILY_PREFIX}2026-02-30`), null);
    assert.equal(dayOfPath(`${DAILY_PREFIX}today`), null);
    assert.equal((await call(db, cfg, req("GET", `${DAILY_PREFIX}2026-13-01`))).status, 404);
    assert.equal(await handleDaily(req("GET", "/api/ranking/challenge"), db, cfg), null);
  });

  it("is reached through the Worker and goes with the account", async () => {
    const { db, raw } = sqlite();
    const env = { DB: d1Over(raw), CLERK_ISSUER: ISSUER } as unknown as Parameters<typeof worker.fetch>[1];
    // Through the Worker, a board anyone may read.
    const res = await worker.fetch(req("GET", `${DAILY_PREFIX}${today()}`), env);
    assert.equal(res.status, 200);
    const cfg = config();
    await send(db, cfg, "user_a", today(), best("Ada", 1.1));
    raw.prepare("DELETE FROM accounts").run();
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM daily_ranking").get()?.n, 0);
  });
});
