// The logbook (components/flightgame/logbook/logbook.ts): the approaches,
// the Challenge's landings and the memory items under their filters,
// newest first, each with one best; the approaches' landings not twice.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newApproach, type LoggedApproach } from "../flightgame/debrief/log";
import type { FailureEntry } from "../flightgame/failures/history";
import type { LandingEntry } from "../flightgame/landing/history";
import { isLogFilter, logBest, logCounts, logRows, recentRows, type LogSources } from "../flightgame/logbook/logbook";
import type { ApproachFacts } from "@/sim/game/approach";

const FACTS: ApproachFacts = {
  v: 1,
  outcome: "landed",
  gateFt: 1000,
  dhFt: 200,
  ceilingFt: null,
  startFt: 3000,
  gate: null,
  callouts: {},
  goAround: null,
  landing: {
    touchdown: { sinkFpm: 150, distM: 400, centreM: 0, casKt: 132, vappKt: 136, pitchDeg: 5, bankDeg: 0, floatS: 7, leversIdle: true, crashed: false },
    peakG: 1.2,
    bounced: false,
    tailStrike: false,
  },
  crash: null,
};
const approach = (at: string): LoggedApproach => ({
  ...newApproach({ dist: 5, angle: 0, side: "R", wind: { fromDeg: 0, speedKt: 0 }, turbulence: "NONE", ceilingFt: null }, FACTS),
  at,
});
const landing = (kind: LandingEntry["kind"], score: number, at: string, rankingG?: number | null): LandingEntry => ({
  id: `${kind}${at}`,
  at,
  kind,
  title: kind === "challenge" ? "Challenge" : "5 NM, straight in",
  detail: "",
  report: { score, grade: score >= 90 ? "Butter" : "Smooth", crashed: false, items: [] },
  ...(rankingG !== undefined ? { rankingG } : {}),
});
const failure = (score: number, at: string): FailureEntry => ({
  id: `f${at}`,
  at,
  mode: "drill",
  title: "WINDSHEAR",
  detail: "Drill",
  report: { failure: "WINDSHEAR", title: "WINDSHEAR", score, grade: "Good", crashed: false, items: [] },
});

const SRC: LogSources = {
  approaches: [approach("2026-11-30T10:00:00Z"), approach("2026-12-01T10:00:00Z")],
  landings: [
    landing("approach", 95, "2026-11-30T10:05:00Z"),
    landing("challenge", 80, "2026-11-30T11:00:00Z", 1.21),
    landing("challenge", 92, "2026-12-01T09:00:00Z", 1.08),
    landing("challenge", 99, "2026-12-01T09:30:00Z", null),
  ],
  failures: [failure(70, "2026-11-29T08:00:00Z"), failure(88, "2026-12-01T08:00:00Z")],
};

describe("the logbook", () => {
  it("three filters, each its own rows, newest first; the approaches' landings not listed twice", () => {
    const ch = logRows(SRC, "challenge");
    assert.deepEqual(ch.map((r) => r.at), ["2026-12-01T09:30:00Z", "2026-12-01T09:00:00Z", "2026-11-30T11:00:00Z"]);
    assert.ok(ch.every((r) => r.kind === "challenge"));
    assert.deepEqual(logRows(SRC, "approaches").map((r) => r.at), ["2026-12-01T10:00:00Z", "2026-11-30T10:00:00Z"]);
    assert.deepEqual(logRows(SRC, "memory").map((r) => r.at), ["2026-12-01T08:00:00Z", "2026-11-29T08:00:00Z"]);
    assert.deepEqual(logCounts(SRC), { approaches: 2, challenge: 3, memory: 2 });
  });

  it("one best each: the approaches' best landing, the Challenge's softest ranked touchdown, the best debrief", () => {
    assert.equal(logBest(SRC, "approaches")!.value, "92");
    assert.deepEqual(logBest(SRC, "challenge"), { value: "1.08 g", label: "softest touchdown" });
    assert.deepEqual(logBest(SRC, "memory"), { value: "88", label: "best, WINDSHEAR" });
    // Challenges with no ranking figure: the best score.
    const old = { ...SRC, landings: [landing("challenge", 77, "2026-11-20T10:00:00Z")] };
    assert.deepEqual(logBest(old, "challenge"), { value: "77", label: "best landing, Smooth" });
    const none: LogSources = { approaches: [], landings: [], failures: [] };
    assert.equal(logBest(none, "approaches"), null);
    assert.equal(logBest(none, "challenge"), null);
    assert.equal(logBest(none, "memory"), null);
  });

  it("the latest of everything flown, for Home", () => {
    assert.deepEqual(recentRows(SRC, 3).map((r) => [r.kind, r.at]), [
      ["approach", "2026-12-01T10:00:00Z"],
      ["challenge", "2026-12-01T09:30:00Z"],
      ["challenge", "2026-12-01T09:00:00Z"],
    ]);
    assert.deepEqual(recentRows({ approaches: [], landings: [], failures: [] }, 3), []);
  });

  it("a filter from the address", () => {
    assert.equal(isLogFilter("challenge"), true);
    assert.equal(isLogFilter("statistics"), false);
    assert.equal(isLogFilter(undefined), false);
  });
});
