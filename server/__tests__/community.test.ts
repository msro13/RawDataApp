import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { handleCommunity } from "../ranking/community";
import { handleRanking } from "../ranking/handlers";
import { handleDaily } from "../ranking/daily";
import worker from "../worker";
import { clerkKeys, d1Over, req, sqlite, ISSUER, signToken, type ClerkKeys } from "./fixtures";
import { weekOf, weeklyEvent } from "../../sim/game/events";
import type { ReplayTrack } from "../../sim/game/replay";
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

describe("saved replays", () => {
  const frame = {
    t: 0, n: 1, e: 0, h: 2, hdg: 90, pitch: 2, bank: 0, strut: 0, gear: 1, conf: 5,
    spoilers: 0, rev: 0, n1: 0.2, wheels: true, raFt: 0, kt: 120, fpm: -100,
  };
  const flight = encodeInvite(invitation({ seed: 35 }, { score: 90, centre: 0, distance: 300, g: 1.1 }));
  const recording = {
    flight, score: 90, weather: { visibilityM: 10000 },
    track: { frames: [frame, { ...frame, t: 0.033 }], crashed: false, sinkFpm: 100 },
  };

  it("keeps recordings private, checks current friendships and revokes links", async () => {
    const { call } = setup();
    await call("saveReplay", undefined, recording, 401);
    await call("library", undefined, undefined, 401);
    const { id } = await call("saveReplay", "user_a", { ...recording, audience: "public" });
    const url = "replay?id=" + id;
    assert.equal((await call(url, "user_a")).score, 90);
    await call(url, undefined, undefined, 404);
    await call("visibility", "user_b", { id, audience: "public" }, 404);
    await call("deleteReplay", "user_b", { id }, 404);
    await call("visibility", "user_a", { id, audience: "everyone" }, 400);

    const { id: board } = await call("create", "user_a", { title: "Friends" });
    const [crew] = (await call("crews", "user_a")).crews as { code: string }[];
    await call("join", "user_b", { code: crew.code });
    await call(url, "user_b", undefined, 404);
    assert.deepEqual((await call("library", "user_b")).friends, []);
    await call("visibility", "user_a", { id, audience: "friends" });
    assert.deepEqual((await call(url, "user_b")).track, recording.track);
    assert.equal(((await call("library", "user_b")).friends as unknown[]).length, 1);
    await call(url, undefined, undefined, 404);
    await call("leave", "user_b", { board });
    await call(url, "user_b", undefined, 404);
    assert.deepEqual((await call("library", "user_b")).friends, []);

    await call("visibility", "user_a", { id, audience: "public" });
    assert.equal((await call(url)).flight, flight);
    await call("visibility", "user_a", { id, audience: "private" });
    await call(url, undefined, undefined, 404);
    await call("deleteReplay", "user_a", { id });
    await call(url, "user_a", undefined, 404);
  });

  it("keeps the aircraft a replay was saved with, and only a known one", async () => {
    const { call } = setup();
    const saved = async (aircraft: unknown) => {
      const { id } = await call("saveReplay", "user_a", { ...recording, aircraft });
      return (await call("replay?id=" + id, "user_a")).aircraft;
    };
    assert.equal(await saved("A350"), "A350");
    assert.equal(await saved("A320"), "A320");
    assert.equal(await saved("B747"), undefined);
    assert.equal(await saved({ evil: true }), undefined);
    assert.equal(await saved(undefined), undefined);
  });

  it("keeps the livery a replay was saved with, and only a known one", async () => {
    const { call } = setup();
    const saved = async (livery: unknown) => {
      const { id } = await call("saveReplay", "user_a", { ...recording, aircraft: "A350", livery });
      return (await call("replay?id=" + id, "user_a")).livery;
    };
    assert.equal(await saved("iberia"), "iberia");
    assert.equal(await saved("another"), undefined);
    assert.equal(await saved({ evil: true }), undefined);
    assert.equal(await saved(undefined), undefined);
  });

  it("keeps the taxiing traffic's clock, and only a number", async () => {
    const { call } = setup();
    const saved = async (taxiSecondsAtTouchdown: unknown) => {
      const { id } = await call("saveReplay", "user_a", { ...recording, track: { ...recording.track, taxiSecondsAtTouchdown } });
      const { track } = await call("replay?id=" + id, "user_a");
      return (track as ReplayTrack).taxiSecondsAtTouchdown;
    };
    assert.equal(await saved(12.5), 12.5);
    assert.equal(await saved(undefined), undefined); // recorded before the traffic moved
    assert.equal(await saved("12"), undefined);
  });

  it("checks the frame order, strips unrelated fields and removes recordings with the account", async () => {
    const { call, db, cfg } = setup();
    await call("saveReplay", "user_a", {}, 400);
    for (const frames of [[frame], [frame, frame], [frame, { ...frame, t: 1, n: null }]]) {
      await call("saveReplay", "user_a", { ...recording, track: { ...recording.track, frames } }, 400);
    }
    const frames = Array.from({ length: 690 }, (_, i) => ({ ...frame, t: (i - 450) / 30, pilot: "secret" }));
    const { id } = await call("saveReplay", "user_a", {
      ...recording, track: { ...recording.track, frames }, weather: { ...recording.weather, email: "secret" },
    });
    const library = await call("library", "user_a");
    assert.ok(!JSON.stringify(library).includes("frames"));
    await call("visibility", "user_a", { id, audience: "public" });
    const request = () => req("GET", "/api/community/replay?id=" + id);
    const result = await handleCommunity(request(), db, cfg);
    assert.equal(result?.headers.get("access-control-allow-origin"), "*");
    const body = await result!.text();
    assert.equal(JSON.parse(body).track.frames.length, frames.length);
    assert.ok(!body.includes("secret"));
    await db.run("DELETE FROM accounts");
    const missing = await handleCommunity(request(), db, cfg);
    assert.equal(missing?.status, 404);
    assert.equal(missing?.headers.get("access-control-allow-origin"), "*");
  });
});
