// The Challenge's ranking, the server's half (server/ranking): each pilot's
// best touchdown kept, the softest first, a tie to whoever reached it
// first, the pilot's own place, and the ranking gone with the account.
//
// Run with: npm run test:server
//
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import type { AuthConfig } from "../auth/handlers";
import { handleAuth } from "../auth/handlers";
import type { Db } from "../db";
import { RANKING_PATH, handleRanking, type RankingBoard, type RankingEntry } from "../ranking/handlers";
import worker from "../worker/index";
import { clerkKeys, d1Over, fakeClerk, ISSUER, req, signToken, sqlite, type ClerkKeys } from "./fixtures";

let clerk: ClerkKeys;
before(async () => {
  clerk = await clerkKeys();
});

// The clock moves a millisecond at each call, so each best has its own
// time (from now: the session tokens are signed by the real clock).
function clock() {
  let t = Date.now();
  return () => new Date((t += 1));
}
const config = (now = clock()): AuthConfig => ({ issuer: ISSUER, secretKey: "sk_test_x", keys: clerk.keys, fetch: fakeClerk().fetchFn, now });
const token = (sub: string) => signToken(clerk.signing, { sub });

async function call(db: Db, cfg: AuthConfig, r: Request) {
  const res = await handleRanking(r, db, cfg);
  assert.ok(res, "handled");
  return { status: res.status, body: (await res.json()) as Record<string, unknown>, headers: res.headers };
}

let landing = 0;
const best = (name: string, g: number, extra: Record<string, unknown> = {}) => ({
  name,
  g,
  score: 90,
  landedAt: "2026-11-21T09:00:00Z",
  clientId: `l${++landing}`,
  appVersion: "3.0",
  ...extra,
});
const send = async (db: Db, cfg: AuthConfig, user: string, body: Record<string, unknown>) =>
  call(db, cfg, req("POST", RANKING_PATH, await token(user), body));
const look = async (db: Db, cfg: AuthConfig, user?: string, query = "") =>
  (await call(db, cfg, req("GET", `${RANKING_PATH}${query}`, user ? await token(user) : undefined))).body as unknown as RankingBoard;
const names = (b: RankingBoard) => b.entries.map((e) => `${e.position}. ${e.name} ${e.g.toFixed(2)}`);

describe("the Challenge's ranking", () => {
  it("ranks each pilot's best, the softest first, and keeps a best until it is beaten", async () => {
    const { db } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_a", best("Ada", 1.12));
    await send(db, cfg, "user_b", best("Bea", 1.05));
    await send(db, cfg, "user_c", best("Cyd", 1.3));
    const first = await send(db, cfg, "user_a", best("Ada", 1.04));
    assert.equal(first.body.improved, true);
    assert.deepEqual((first.body.me as RankingEntry).position, 1);
    // A harder landing later does not replace the best.
    const worse = await send(db, cfg, "user_a", best("Ada", 1.2));
    assert.equal(worse.body.improved, false);
    assert.equal((worse.body.me as RankingEntry).g, 1.04);
    const b = await look(db, cfg);
    assert.deepEqual(names(b), ["1. Ada 1.04", "2. Bea 1.05", "3. Cyd 1.30"]);
    assert.equal(b.total, 3);
    assert.equal(b.me, null);
  });

  it("gives a tie to whoever reached it first, and rounds to the hundredth the app shows", async () => {
    const { db } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_b", best("Bea", 1.061)); // 1.06
    await send(db, cfg, "user_a", best("Ada", 1.058)); // 1.06, later
    assert.deepEqual(names(await look(db, cfg)), ["1. Bea 1.06", "2. Ada 1.06"]);
    // The same figure again is not a new best: Bea keeps her place.
    await send(db, cfg, "user_b", best("Bea", 1.06));
    assert.deepEqual(names(await look(db, cfg)), ["1. Bea 1.06", "2. Ada 1.06"]);
  });

  it("shows the name the pilot chose last, whatever the landing", async () => {
    const { db } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_a", best("Pilot", 1.08));
    await send(db, cfg, "user_a", best("Ada.F", 1.4));
    assert.deepEqual(names(await look(db, cfg)), ["1. Ada.F 1.08"]);
  });

  it("gives the signed-in pilot's own place, also beyond the list's end", async () => {
    const { db } = sqlite();
    const cfg = config();
    for (let i = 0; i < 5; i++) await send(db, cfg, `user_${i}`, best(`Pilot${i}`, 1.01 + i / 100));
    const top = await look(db, cfg, "user_1", "?limit=2");
    assert.deepEqual(names(top), ["1. Pilot0 1.01", "2. Pilot1 1.02"]);
    assert.equal(top.entries[1].me, true);
    assert.deepEqual([top.me?.position, top.me?.name], [2, "Pilot1"]);
    const beyond = await look(db, cfg, "user_4", "?limit=2");
    assert.deepEqual([beyond.me?.position, beyond.me?.g, beyond.total], [5, 1.05, 5]);
    // Signed in, no landing sent yet.
    assert.equal((await look(db, cfg, "user_new")).me, null);
  });

  it("ranks a landing for one account only: another sending it is refused", async () => {
    // One phone signed in with Google, then Apple (28 Nov 2026): the same
    // landing was first and second.
    const { db } = sqlite();
    const cfg = config();
    const landing = best("Pilot", 1.24);
    assert.equal((await send(db, cfg, "user_google", landing)).status, 200);
    const again = await send(db, cfg, "user_apple", landing);
    assert.deepEqual([again.status, again.body.error], [409, "landing_ranked"]);
    assert.deepEqual(names(await look(db, cfg)), ["1. Pilot 1.24"]);
    // Its own account may send it again (the name changed), and the other
    // account's own landings still rank.
    assert.equal((await send(db, cfg, "user_google", { ...landing, name: "Ada" })).status, 200);
    assert.equal((await send(db, cfg, "user_apple", best("Bea", 1.3))).status, 200);
    assert.deepEqual(names(await look(db, cfg)), ["1. Ada 1.24", "2. Bea 1.30"]);
  });

  it("makes the account if the link at sign-in did not", async () => {
    const { db, raw } = sqlite();
    const cfg = config();
    const r = await send(db, cfg, "user_a", best("Ada", 1.1));
    assert.equal(r.status, 200);
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM accounts").get()?.n, 1);
  });

  it("keeps a pilot under review in place, marked with the review's note", async () => {
    // 16 Dec 2026, the user: an asterisk on Sander, pending verification.
    const { db, raw } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_a", best("Ada", 1.11));
    await send(db, cfg, "user_s", best("Sander", 1.11));
    await send(db, cfg, "user_b", best("Bea", 1.2));
    const id = raw.prepare("SELECT id FROM accounts WHERE clerk_user_id = 'user_s'").get()?.id;
    raw.prepare("INSERT INTO ranking_reviews (account, note, since) VALUES (?, 'Ongoing Investigation', '2026-12-16')").run(id as string);
    const b = await look(db, cfg, "user_s", "?around=1");
    assert.deepEqual(names(b), ["1. Ada 1.11", "2. Sander 1.11", "3. Bea 1.20"]);
    assert.deepEqual(b.entries.map((e) => e.review ?? null), [null, "Ongoing Investigation", null]);
    assert.equal(b.me?.review, "Ongoing Investigation");
    assert.deepEqual(b.around?.map((e) => e.review ?? null), [null, "Ongoing Investigation", null]);
    // A pilot not under review carries no note at all.
    assert.equal("review" in b.entries[0], false);
    // Lifted: the mark goes.
    raw.prepare("DELETE FROM ranking_reviews").run();
    assert.equal((await look(db, cfg)).entries[1].review, undefined);
  });

  it("refuses a request without a session, and figures no landing gives", async () => {
    const { db } = sqlite();
    const cfg = config();
    const none = await call(db, cfg, req("POST", RANKING_PATH, undefined, best("Ada", 1.1)));
    assert.deepEqual([none.status, none.body.error], [401, "no_session"]);
    const forged = await call(db, cfg, req("GET", RANKING_PATH, await signToken(clerk.other, { sub: "user_a" })));
    assert.equal(forged.status, 401);
    const bad = [
      best("Ada", 0.9),
      best("Ada", 4.5),
      best("Ada", Number.NaN),
      best("Ada", "1.1" as unknown as number),
      best("A", 1.1),
      best("Ada Lovelace", 1.1),
      best("Ada", 1.1, { score: 101 }),
      best("Ada", 1.1, { landedAt: "yesterday" }),
      best("Ada", 1.1, { clientId: "a b" }),
    ];
    for (const body of bad) assert.equal((await send(db, cfg, "user_a", body)).status, 400, JSON.stringify(body));
    assert.equal((await look(db, cfg)).total, 0);
    const wrong = await call(db, cfg, req("DELETE", RANKING_PATH, await token("user_a")));
    assert.equal(wrong.status, 405);
  });

  it("keeps a landing's time no later than the server's", async () => {
    const { db } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_a", best("Ada", 1.1, { landedAt: "2999-01-01T00:00:00Z" }));
    const at = (await look(db, cfg)).entries[0].landedAt;
    assert.ok(new Date(at).getTime() <= Date.now() + 1000, at);
  });

  it("is readable from the web build's origin", async () => {
    const { db } = sqlite();
    const r = await call(db, config(), req("GET", RANKING_PATH));
    assert.equal(r.headers.get("access-control-allow-origin"), "*");
  });

  it("goes with the account when it is deleted", async () => {
    const { db, raw } = sqlite();
    const cfg = config();
    await send(db, cfg, "user_a", best("Ada", 1.1));
    await send(db, cfg, "user_b", best("Bea", 1.2));
    const res = await handleAuth(req("DELETE", "/api/account", await token("user_a")), db, cfg);
    assert.equal(res?.status, 200);
    assert.deepEqual(names(await look(db, cfg)), ["1. Bea 1.20"]);
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM challenge_ranking").get()?.n, 1);
  });

  it("is served by the Worker", async () => {
    const { raw } = sqlite();
    const env = { DB: d1Over(raw), CLERK_ISSUER: ISSUER };
    const r = await worker.fetch(req("GET", RANKING_PATH), env);
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { entries: [], total: 0, me: null });
  });
});
