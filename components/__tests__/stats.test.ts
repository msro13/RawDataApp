// The pilot's statistics on Profile (components/progress/stats.ts), the line
// under their name (pilotLine) and the dashboard's four tabs
// (components/tabs/tabs.ts), 14 Dec 2026.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newApproach, type LoggedApproach } from "@/components/flightgame/debrief/log";
import type { FailureEntry } from "@/components/flightgame/failures/history";
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { hasStats, pilotStats } from "@/components/progress/stats";
import { TABS } from "@/components/tabs/tabs";
import { pilotLine } from "@/components/tester/profile";
import type { ApproachFacts } from "@/sim/game/approach";

const GATE = { heightFt: 1000, conf: "FULL" as const, gearDown: true, speedErrKt: 2, locDots: 0.1, gsDots: 0.2, vsFpm: -760, bankDeg: 1, pitchDeg: 2.5 };
const GO_AROUND: ApproachFacts = {
  v: 1,
  outcome: "go-around",
  gateFt: 1000,
  dhFt: 200,
  ceilingFt: 100,
  startFt: 3000,
  gate: GATE,
  callouts: {},
  goAround: { fromFt: 200, lowestFt: 165, captured: true },
  landing: null,
  crash: null,
};
const approach = (facts: ApproachFacts): LoggedApproach =>
  newApproach({ dist: 10, angle: 30, side: "L", wind: { fromDeg: 0, speedKt: 0, gustKt: 0 }, turbulence: "NONE", ceilingFt: null }, facts);

const landing = (kind: LandingEntry["kind"], rankingG?: number) => ({ kind, rankingG, report: { score: 80 } }) as unknown as LandingEntry;

const NONE = { landings: [], approaches: [], failures: [], quizBest: null };

describe("pilot statistics", () => {
  it("shows dashes and nothing to show before anything is flown", () => {
    const s = pilotStats(NONE);
    assert.equal(s.length, 6);
    assert.deepEqual(
      s.map((x) => x.value),
      ["0", "–", "0", "–", "0", "–"],
    );
    assert.equal(hasStats(NONE), false);
  });

  it("counts every landing, takes the softest ranked Challenge, the gate's share and the quiz's best", () => {
    const src = {
      landings: [landing("challenge", 1.31), landing("challenge", 1.08), landing("daily", 1.01), landing("approach")],
      approaches: [approach(GO_AROUND), approach({ ...GO_AROUND, gate: { ...GATE, conf: "3" } }), approach({ ...GO_AROUND, gate: null })],
      failures: [{} as FailureEntry],
      quizBest: 90,
    };
    const s = pilotStats(src);
    assert.deepEqual(s[0], { value: "4", label: "landings" });
    assert.deepEqual(s[1], { value: "1.08 g", label: "softest touchdown" }); // the Daily's is its own board
    assert.deepEqual(s[2], { value: "3", label: "approaches" });
    assert.deepEqual(s[3], { value: "50%", label: "stable at the gate" }); // one of the two that reached it
    assert.deepEqual(s[4], { value: "1", label: "drill" });
    assert.deepEqual(s[5], { value: "90%", label: "best quiz" });
    assert.equal(hasStats(src), true);
  });
});

describe("the tab bar", () => {
  it("has four tabs: Home, Train, Ranking, Profile, each on its own route", () => {
    assert.deepEqual(
      TABS.map((t) => t.label),
      ["Home", "Train", "Ranking", "Profile"],
    );
    assert.equal(new Set(TABS.map((t) => t.name)).size, 4);
    for (const t of TABS) assert.equal(t.href, `/${t.name}`);
    // The Ranking tab is not /ranking, the modal Home's card and the report open.
    assert.notEqual(TABS.find((t) => t.label === "Ranking")?.href, "/ranking");
  });
});

describe("Profile's line under the name", () => {
  it("says what they fly and from which seat, as far as they said", () => {
    assert.equal(pilotLine({ aircraft: "A320", role: "FO" }), "Airbus A320 · First Officer");
    assert.equal(pilotLine({ aircraft: "None", role: "Captain" }), "Captain");
    assert.equal(pilotLine({ aircraft: null, role: null }), null);
    assert.equal(pilotLine({ aircraft: "Others", role: "Others" }), null);
  });
});
