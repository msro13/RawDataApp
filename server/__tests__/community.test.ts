import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { handleCommunity } from "../ranking/community";
import { handleRanking } from "../ranking/handlers";
import { handleDaily } from "../ranking/daily";
import worker from "../worker";
import { clerkKeys, d1Over, req, sqlite, ISSUER, signToken, type ClerkKeys } from "./fixtures";
import { weekOf, weeklyEvent } from "../../sim/game/events";
import { encodeInvite, invitation } from "../../components/community/invite";

let clerk: ClerkKeys;
before(async () => { clerk = await clerkKeys(); });
function setup() {
  const { db } = sqlite();
  const cfg = { issuer: ISSUER, keys: clerk.keys };
  async function call(action: string, sub?: string, body?: Record<string, unknown>, expected = 200) {
    const request = req(body ? "POST" : "GET", "/api/community/" + action, sub ? await signToken(clerk.signing, { sub }) : undefined, body);
    const response = await handleCommunity(request, db, cfg);
    assert.ok(response);
    const answer = await response.json() as Record<string, unknown>;
    assert.equal(response.status, expected, JSON.stringify(answer));
    return answer;
  }
  return { db, cfg, call };
}
const week = weekOf();
const runs = Array.from({ length: weeklyEvent(week).index === 3 ? 3 : 1 }, () => ({ score: 95, centre: -110, stable: true }));
const entry = { name: "Ada", week, runs };

describe("community API", () => {
  it("checks dates, sign-in and valid entries while keeping the public event readable", async () => {
    const { call, db } = setup();
    await call("submit", undefined, entry, 401);
    await call("submit", "user_a", { ...entry, week: "2000-01-03" }, 409);
    await call("submit", "user_a", { ...entry, name: "   " }, 400);
    await call("submit", "user_a", { ...entry, runs: [] }, 400);
    await call("submit", "user_a", { ...entry, runs: runs.map(r => ({ ...r, score: 101 })) }, 400);
    assert.equal((await call("submit", "user_a", entry)).improved, true);
    assert.equal((await call("submit", "user_a", entry)).improved, false);
    const board = await call("board");
    assert.equal((board.places as unknown[]).length, 1);
    assert.ok(!JSON.stringify(board).includes("user_a"));
    await db.run("UPDATE event_results SET week='2000-01-03'");
    assert.deepEqual((await call("board", "user_a")).badges, ["2000-01-03"]);
    await db.run("DELETE FROM accounts");
    assert.equal(await db.first("SELECT * FROM event_badges"), null);
  });
  it("serves an anonymous event from the Worker without exposing account data", async () => {
    const { raw } = sqlite();
    const r = await worker.fetch(req("GET", "/api/community/board"), { DB: d1Over(raw), CLERK_ISSUER: ISSUER });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("access-control-allow-origin"), "*");
    assert.deepEqual(await r.json(), { week, places: [], badges: [], challenge: null, captain: null });
  });

  it("features only the consenting guest’s public result for the current event", async () => {
    const { db, call, cfg } = setup();
    await call("submit", "user_a", entry);
    const guestWeek = "2026-12-28";
    const board = async () => (await (await handleCommunity(req("GET", "/api/community/board"), db,
      { ...cfg, now: () => new Date(guestWeek) }))!.json() as { captain: unknown }).captain;
    await db.run("UPDATE event_results SET week=?, points=82", [guestWeek]);
    assert.equal(await board(), null);
    await db.run("INSERT INTO guest_captains SELECT ?,id FROM accounts", [guestWeek]);
    assert.deepEqual(await board(), { name: "Ada", points: 82 });
    await db.run("UPDATE event_results SET board='private'");
    assert.equal(await board(), null);
    await db.run("DELETE FROM accounts");
    assert.equal(await db.first("SELECT * FROM guest_captains"), null);
  });

  it("requires membership, rotates codes, separates custom scores and cleans up on leave", async () => {
    const { call, db } = setup();
    const { id } = await call("create", "user_a", { title: "Layover" });
    const path = "board?board=" + id;
    const crew = (await call("crews", "user_a")).crews as { code: string }[];
    const code = crew[0].code;
    await call(path, undefined, undefined, 401);
    await call(path, "user_b", undefined, 403);
    await call("submit", "user_b", { ...entry, board: id }, 403);
    await call("join", "user_b", { code });
    await call("rotate", "user_b", { board: id }, 403);
    await call("rotate", "user_a", { board: id });
    await call("join", "user_c", { code }, 404);
    const flight = encodeInvite(invitation({ seed: 7 }, { score: 84, g: 1.4, centre: -100, distance: 400 }));
    await call("set", "user_b", { board: id, flight });
    await call("set", "user_a", { board: id, flight }, 409);
    await call("submit", "user_a", { ...entry, board: id, runs: runs.slice(0, 1), custom: "1", flight });
    await call("submit", "user_b", { ...entry, board: id });
    assert.deepEqual((await call("board")).places, []);
    assert.equal((await call(path, "user_a")).challenge, flight);
    assert.equal(((await call(path + "&custom=1", "user_b")).places as unknown[]).length, 1);
    await call("leave", "user_b", { board: id });
    await call(path, "user_b", undefined, 403);
    assert.equal(await db.first("SELECT * FROM event_results"), null);
    await call("leave", "user_a", { board: id });
    assert.equal(await db.first("SELECT * FROM crew_members"), null);
  });
  it("finds the true neighbours beyond the first page on either ranking", async () => {
    const { cfg, db } = setup();
    const date = new Date().toISOString();
    for (let i = 0; i < 9; i++) {
      const id = "user_" + i;
      await db.run("INSERT INTO accounts(id,clerk_user_id,created_at,last_sign_in) VALUES(?,?,?,?)", [id, id, date, date]);
      const fields = [id, "Pilot" + i, 100 + i, date, id, date, date];
      await db.run("INSERT INTO challenge_ranking VALUES(?,?,?,90,?,?,NULL,?,?)", fields);
      await db.run("INSERT INTO daily_ranking VALUES(?,?,?,?,90,?,?,NULL,?,?)", [date.slice(0, 10), ...fields]);
    }
    const token = await signToken(clerk.signing, { sub: "user_6" });
    for (const [handler, path] of [[handleRanking, "challenge"], [handleDaily, "daily/" + date.slice(0, 10)]] as const) {
      const r = await handler(req("GET", "/api/ranking/" + path + "?limit=2&around=1", token), db, cfg);
      const b = await r!.json() as { around: { position: number }[] };
      assert.deepEqual(b.around.map(x => x.position), [5, 6, 7, 8, 9]);
    }
  });
});
