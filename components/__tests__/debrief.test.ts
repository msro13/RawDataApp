// The approach log (components/flightgame/debrief/log.ts): what it saves,
// how it reads back, what the Approach tab and Home make of it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  logSummary,
  MAX_APPROACHES,
  newApproach,
  parseFacts,
  parseLog,
  sameSetup,
  serializeLog,
  setupLine,
  setupText,
  shortResult,
  whenFlown,
  type LoggedApproach,
  type LoggedSetup,
} from "../flightgame/debrief/log";
import type { ApproachFacts } from "@/sim/game/approach";

const SETUP: LoggedSetup = {
  dist: 10,
  angle: 30,
  side: "L",
  wind: { fromDeg: 130, speedKt: 15, gustKt: 25 },
  turbulence: "LIGHT",
  ceilingFt: 500,
};

const LANDED: ApproachFacts = {
  v: 1,
  outcome: "landed",
  gateFt: 1000,
  dhFt: 200,
  ceilingFt: 500,
  startFt: 3000,
  gate: { heightFt: 1000, conf: "FULL", gearDown: true, speedErrKt: 2, locDots: 0.1, gsDots: 0.2, vsFpm: -760, bankDeg: 1, pitchDeg: 2.5 },
  callouts: { SPEED: { count: 1, worst: 12, worstFt: 640 } },
  goAround: null,
  landing: {
    touchdown: { sinkFpm: 150, distM: 400, centreM: 0, casKt: 132, vappKt: 136, pitchDeg: 5, bankDeg: 0, floatS: 7, leversIdle: true, crashed: false },
    peakG: 1.2,
    bounced: false,
    tailStrike: false,
  },
  crash: null,
};
const GO_AROUND: ApproachFacts = {
  ...LANDED,
  outcome: "go-around",
  ceilingFt: 100,
  callouts: {},
  landing: null,
  goAround: { fromFt: 200, lowestFt: 165, captured: true },
};
const CRASH: ApproachFacts = { ...LANDED, outcome: "crash", gate: { ...LANDED.gate!, conf: "3" }, crash: "GEAR NOT DOWN" };

const entry = (facts: ApproachFacts, at = "2026-11-18T14:05:00.000Z", setup = SETUP): LoggedApproach => ({ ...newApproach(setup, facts), at });

describe("approach log", () => {
  it("keeps the rain and time of day with a flight and distinguishes it from a dry retry", () => {
    const wet: LoggedSetup = { ...SETUP, timeOfDay: "night", rain: "heavy", ceilingFt: null };
    const [flight] = parseLog(serializeLog([entry(LANDED, undefined, wet)]))!;
    assert.deepEqual(flight.setup, wet);
    assert.match(setupText(flight.setup), /visibility 3 km · Night · Heavy rain/);
    assert.ok(!sameSetup(wet, { ...wet, timeOfDay: "day" }));
    assert.ok(!sameSetup(wet, { ...wet, rain: "steady" }));
    assert.ok(sameSetup(SETUP, { ...SETUP, rain: "off", timeOfDay: "day" }));
  });

  it("reads back what it saved, the wind as its ATIS text", () => {
    const log = [entry(LANDED), entry(GO_AROUND), entry(CRASH)];
    const text = serializeLog(log);
    assert.match(text, /"wind":"130\/15G25"/);
    assert.deepEqual(parseLog(text), log);
    // One kept before runway 35: its wind turns with the runway.
    const { rwy, ...before } = JSON.parse(text);
    assert.equal(rwy, "35");
    assert.equal(parseLog(JSON.stringify(before))![0].setup.wind.fromDeg, log[0].setup.wind.fromDeg - 10);
  });

  it("leaves out an entry that does not read, and a log of another version", () => {
    const good = entry(LANDED);
    const text = JSON.stringify({
      v: 1,
      approaches: [
        { ...good, setup: { ...good.setup, wind: "130/15G25" } },
        { ...good, id: "b", facts: { ...LANDED, v: 2 } },
        { ...good, id: "c", facts: { ...LANDED, outcome: "taxied" } },
        { ...good, id: "d", facts: { ...LANDED, gate: { ...LANDED.gate, conf: "5" } } },
        { ...good, id: "e", setup: { ...good.setup, wind: "fresh" } },
        { id: "f" },
      ],
    });
    assert.deepEqual(parseLog(text)?.map((e) => e.id), [good.id]);
    assert.equal(parseLog(JSON.stringify({ v: 2, approaches: [] })), null);
    assert.equal(parseLog("{"), null);
    assert.equal(parseLog(null), null);
    assert.equal(parseFacts({ ...LANDED, callouts: { SPEED: { count: "1" } } }), null);
  });

  it("keeps the latest approaches only", () => {
    const log = Array.from({ length: MAX_APPROACHES + 5 }, (_, i) => ({ ...entry(LANDED), id: `a${i}` }));
    const back = parseLog(serializeLog(log))!;
    assert.equal(back.length, MAX_APPROACHES);
    assert.equal(back[back.length - 1].id, `a${MAX_APPROACHES + 4}`);
  });

  it("sums up how many were flown, stable at the gate, how they ended, the best landing", () => {
    const s = logSummary([entry(LANDED), entry(GO_AROUND), entry(CRASH), entry({ ...LANDED, gate: null, startFt: 690 })]);
    assert.deepEqual(s, {
      flown: 4,
      checked: 3,
      stable: 2,
      landed: 2,
      goArounds: 1,
      crashes: 1,
      bestLanding: { score: 92, grade: "Butter" },
    });
    assert.deepEqual(logSummary([]).bestLanding, null);
  });

  it("in words: the setup, the result, when", () => {
    assert.equal(setupLine(SETUP), "10 NM, 30° from the left · 130/15G25 · Cloud 500 ft");
    assert.equal(setupLine({ ...SETUP, angle: 0, wind: { fromDeg: 0, speedKt: 0 }, ceilingFt: null }), "10 NM, straight in · Calm · No ceiling");
    assert.match(setupText(SETUP), /^10 NM, 30° from the left · 130\/15G25 · Light turbulence · Cloud 500 ft, /);
    assert.equal(shortResult(entry(LANDED)), "1 callout on final · Butter 92");
    assert.equal(shortResult(entry(GO_AROUND)), "Go-around at the minimum");
    assert.equal(shortResult(entry(CRASH)), "Crash");
    const now = new Date(2026, 10, 18, 16, 0);
    assert.equal(whenFlown(new Date(2026, 10, 18, 14, 5).toISOString(), now), "Today 14:05");
    assert.equal(whenFlown(new Date(2026, 10, 17, 9, 12).toISOString(), now), "Yesterday 09:12");
    assert.match(whenFlown(new Date(2026, 10, 10, 8, 0).toISOString(), now), /^Tue,? 10 Nov 08:00$/);
  });

  it("Home's card: the same setup whatever the side when straight in, and the stick's sensitivity apart", () => {
    assert.ok(sameSetup(SETUP, { ...SETUP, wind: { fromDeg: 130, speedKt: 15, gustKt: 25 } }));
    assert.ok(!sameSetup(SETUP, { ...SETUP, side: "R" }));
    assert.ok(sameSetup({ ...SETUP, angle: 0 }, { ...SETUP, angle: 0, side: "R" }));
    assert.ok(!sameSetup(SETUP, { ...SETUP, ceilingFt: null }));
    assert.ok(!sameSetup(SETUP, { ...SETUP, turbulence: "NONE" }));
    assert.ok(!sameSetup(SETUP, { ...SETUP, wind: { fromDeg: 130, speedKt: 15 } }));
  });
});
