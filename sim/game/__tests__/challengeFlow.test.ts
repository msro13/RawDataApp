// The Challenge's flow (sim/game/challengeFlow.ts): How to land the first
// time, the countdown, GO, the touchdown's stamp, the report and a retry.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { COUNT_AGAIN, COUNT_FIRST, flowFlying, flowInit, flowStep, STAMP_S, type ChallengeFlow, type FlowEvent } from "../challengeFlow";
import { PEAK_G_S } from "../landing";

const run = (f: ChallengeFlow, ...events: FlowEvent[]) => events.reduce(flowStep, f);
const counts = (n: number): FlowEvent[] => Array.from({ length: n }, () => ({ type: "count" }));
const tick = (t: number, peakG = 1.12): FlowEvent => ({ type: "tick", t, peakG, bounced: false, crashed: false });

describe("challengeFlow", () => {
  it("opens on How to land the first time, else on the countdown", () => {
    assert.equal(flowInit(true).phase, "brief");
    const f = flowInit(false);
    assert.equal(f.phase, "countdown");
    assert.equal(f.count, COUNT_FIRST);
    assert.equal(flowFlying(f), false);
  });

  it("counts 3, 2, 1, then flies with GO showing, then GO goes", () => {
    let f = run(flowInit(true), { type: "start" });
    assert.deepEqual([f.phase, f.count], ["countdown", 3]);
    f = run(f, ...counts(2));
    assert.deepEqual([f.phase, f.count], ["countdown", 1]);
    f = run(f, { type: "count" });
    assert.deepEqual([f.phase, f.count, f.runs], ["flying", 0, 1]);
    assert.equal(flowFlying(f), true);
    f = run(f, { type: "count" });
    assert.deepEqual([f.phase, f.count], ["flying", null]);
    // Nothing further to count.
    assert.equal(run(f, { type: "count" }), f);
  });

  it("stamps the touchdown's figure once its load factor is in, for a while", () => {
    let f = run(flowInit(false), ...counts(COUNT_FIRST + 1), { type: "touchdown", t: 30 });
    assert.equal(f.phase, "landed");
    assert.equal(flowFlying(f), true);
    f = run(f, tick(30 + PEAK_G_S - 0.1));
    assert.equal(f.stamp, null);
    f = run(f, tick(30 + PEAK_G_S, 1.074));
    assert.deepEqual(f.stamp, { g: 1.07, bounced: false, crashed: false });
    // Kept as it was, whatever comes later in its window.
    const same = run(f, tick(30 + PEAK_G_S + 1, 1.3));
    assert.equal(same, f);
    f = run(f, tick(30 + PEAK_G_S + STAMP_S));
    assert.equal(f.stamp, null);
  });

  it("returns the same state for a tick that changes nothing", () => {
    const f = run(flowInit(false), ...counts(COUNT_FIRST + 1));
    assert.equal(run(f, tick(5)), f); // not landed yet
    const landed = run(f, { type: "touchdown", t: 10 });
    assert.equal(run(landed, tick(10.5)), landed);
  });

  it("stops at the report, and a retry counts down again, shorter", () => {
    let f = run(flowInit(false), ...counts(COUNT_FIRST + 1), { type: "touchdown", t: 30 }, tick(32.5), { type: "report" });
    assert.equal(f.phase, "report");
    assert.equal(f.stamp, null);
    assert.equal(flowFlying(f), false);
    const before = f.attempt;
    f = run(f, { type: "retry" });
    assert.deepEqual([f.phase, f.count, f.tdT], ["countdown", COUNT_AGAIN, null]);
    assert.ok(f.attempt > before);
    f = run(f, ...counts(COUNT_AGAIN));
    assert.deepEqual([f.phase, f.runs], ["flying", 2]);
  });

  it("restarts from anywhere, How to land included", () => {
    const f = run(flowInit(true), { type: "retry" });
    assert.deepEqual([f.phase, f.count], ["countdown", COUNT_FIRST]);
    const mid = run(flowInit(false), { type: "count" });
    const again = run(mid, { type: "retry" });
    assert.equal(again.count, COUNT_FIRST); // nothing flown yet
    assert.ok(again.attempt > mid.attempt);
  });

  it("ignores a touchdown or a report out of turn", () => {
    const f = flowInit(false);
    assert.equal(run(f, { type: "touchdown", t: 1 }), f);
    assert.equal(run(f, { type: "report" }), f);
    assert.equal(run(flowInit(true), { type: "start" }, { type: "start" }).count, COUNT_FIRST);
  });
});
