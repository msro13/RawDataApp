// The landings shared with a link (server/ranking/landings.ts): kept
// without an account, checked, and gone when the link expires.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { encodeInvite, invitation, resultOf } from "../../components/community/invite";
import { packLanding, packTrack, unpackLanding, type SharedLanding } from "../../components/community/sharedLanding";
import { flownLanding } from "../../sim/game/flownLanding";
import { landingReport, rankingCheck } from "../../sim/game/landing";
import { DAY_CEILING, handleLandings } from "../ranking/landings";
import worker from "../worker";
import { d1Over, ISSUER, req, sqlite } from "./fixtures";

const now = new Date();
const { record, track: film } = flownLanding();
const track = JSON.parse(JSON.stringify(film)) as typeof film; // as it travels: no −0
const target = resultOf(landingReport(record)!.score, rankingCheck(record).g!, record.touchdown!);
const flight = encodeInvite(invitation({ seed: 7 }, target, now));
const landing: SharedLanding = {
  flight, track, weather: { visibilityM: 10000, wind: { fromDeg: 330, speedKt: 10 } }, aircraft: "A320", livery: "vueling",
  facts: { touchdown: record.touchdown!, peakG: record.peakG, spoilersOut: record.spoilersOut },
};
const body = JSON.parse(packLanding(landing)) as Record<string, unknown>;

function setup() {
  const { db, raw } = sqlite();
  const call = async (r: Request, at = now) => {
    const answer = (await handleLandings(r, db, at))!;
    assert.equal(answer.headers.get("access-control-allow-origin"), "*");
    return { status: answer.status, text: await answer.text() };
  };
  const send = async (data: Record<string, unknown>, at = now) => {
    const { status, text } = await call(req("POST", "/api/landings", undefined, data), at);
    return { status, id: JSON.parse(text).id as string };
  };
  const open = (id: string, at = now) => call(req("GET", "/api/landings?id=" + id), at);
  return { db, raw, call, send, open };
}

describe("shared landings", () => {
  it("answers whoever has the link with the landing as it was flown", async () => {
    const { send, open, db } = setup();
    const { status, id } = await send({ ...body, name: "Ada", weather: { ...landing.weather, email: "x@y.z" } });
    assert.equal(status, 200);
    const { text } = await open(id);
    assert.ok(!text.includes("Ada") && !text.includes("x@y.z"));
    const back = unpackLanding(JSON.parse(text), flight)!;
    assert.deepEqual(back.track, track);
    assert.deepEqual(back.facts, landing.facts);
    assert.deepEqual([back.aircraft, back.livery], ["A320", "vueling"]);
    assert.deepEqual(back.weather.wind, landing.weather.wind);
    assert.deepEqual(Object.keys((await db.first("SELECT * FROM shared_landings"))!), ["id", "created", "expires", "landing"]);
  });
  it("takes a replay without its figures, from the library", async () => {
    const { send, open } = setup();
    const { status, id } = await send({ ...body, facts: undefined });
    assert.equal(status, 200);
    assert.equal(unpackLanding(JSON.parse((await open(id)).text), flight)!.facts, undefined);
  });
  it("refuses what is not a landing, or not the challenge's", async () => {
    const { send, db } = setup();
    const facts = landing.facts!;
    const packed = packTrack(track);
    for (const bad of [
      {},
      { ...body, flight: "x" },
      { ...body, facts: { ...facts, peakG: facts.peakG + 0.2 } },
      { ...body, facts: null },
      { ...body, track },
      { ...body, track: { ...packed, columns: packed.columns.map((c) => c.map(() => "x")) } },
      { ...body, track: { ...packed, columns: packed.columns.map((c) => c.map(() => 1)) } }, // time must run
    ]) assert.equal((await send(bad)).status, 400);
    assert.equal(await db.first("SELECT * FROM shared_landings"), null);
  });
  it("is gone with the link, and removed", async () => {
    const { send, open, db } = setup();
    const { id } = await send(body);
    const day = (n: number) => new Date(now.getTime() + n * 86400000);
    assert.equal((await open(id, day(30))).status, 200);
    assert.equal((await open(id, day(31))).status, 404);
    assert.equal((await open("0".repeat(32))).status, 404);
    assert.equal((await open("' OR 1=1")).status, 404);
    const later = encodeInvite(invitation({ seed: 7 }, target, day(31)));
    assert.equal((await send({ ...body, flight: later }, day(31))).status, 200);
    assert.equal((await db.all("SELECT id FROM shared_landings")).length, 1);
  });
  it("stops at the day's ceiling", async () => {
    const { send, raw } = setup();
    const add = raw.prepare("INSERT INTO shared_landings VALUES(?, ?, '2999-01-01', '{}')");
    for (let k = 0; k < DAY_CEILING; k++) add.run(String(k), now.toISOString().slice(0, 10));
    assert.equal((await send(body)).status, 503);
    assert.equal((await send({ ...body, flight }, new Date(now.getTime() + 86400000))).status, 200);
  });
  it("is on the Worker", async () => {
    const { raw } = sqlite();
    const env = { DB: d1Over(raw), CLERK_ISSUER: ISSUER };
    const r = await worker.fetch(req("POST", "/api/landings", undefined, body), env);
    const { id } = (await r.json()) as { id: string };
    assert.equal((await worker.fetch(req("GET", "/api/landings?id=" + id), env)).status, 200);
    assert.equal((await worker.fetch(req("DELETE", "/api/landings?id=" + id), env)).status, 405);
  });
});
