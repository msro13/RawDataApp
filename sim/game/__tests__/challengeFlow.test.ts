// The Challenge's flow (sim/game/challengeFlow.ts): the first landing's
// lesson, the flight, the touchdown's stamp, the report and a retry.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { flowFlying, flowInit, flowStep, STAMP_S, type ChallengeFlow, type FlowEvent } from "../challengeFlow";
import { PEAK_G_S } from "../landing";

const run = (f: ChallengeFlow, ...events: FlowEvent[]) => events.reduce(flowStep, f);
const tick = (t: number, peakG = 1.12): FlowEvent => ({ type: "tick", t, peakG, bounced: false, crashed: false });

describe("challengeFlow", () => {
  it("flies at once, with nothing to wait for", () => {
    const f = flowInit(false);
    assert.equal(f.phase, "flying");
    assert.equal(flowFlying(f), true);
  });

  it("opens on the lesson the first time, and flies at its start", () => {
    const brief = flowInit(true);
    assert.equal(brief.phase, "brief");
    assert.equal(flowFlying(brief), false);
    const f = run(brief, { type: "start" });
    assert.equal(f.phase, "flying");
    assert.ok(f.attempt > brief.attempt);
    assert.equal(run(f, { type: "start" }), f); // already flying
  });

  it("stamps the touchdown's figure once its load factor is in, for a while", () => {
    let f = run(flowInit(false), { type: "touchdown", t: 30 });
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

  it("says a tail strike that comes while the figure shows, the figure kept", () => {
    const at = 30 + PEAK_G_S;
    const f = run(flowInit(false), { type: "touchdown", t: 30 }, tick(at, 1.074));
    const struck = run(f, { type: "tick", t: at + 1, peakG: 1.3, bounced: true, crashed: false, tailStrike: true });
    assert.deepEqual(struck.stamp, { g: 1.07, bounced: false, crashed: false, tailStrike: true });
    // Once said, a later tick changes nothing.
    assert.equal(run(struck, { type: "tick", t: at + 1.5, peakG: 1.3, bounced: true, crashed: false, tailStrike: true }), struck);
  });

  it("returns the same state for a tick that changes nothing", () => {
    const f = flowInit(false);
    assert.equal(run(f, tick(5)), f); // not landed yet
    const landed = run(f, { type: "touchdown", t: 10 });
    assert.equal(run(landed, tick(10.5)), landed);
  });

  it("stops at the report, and a retry flies again at once", () => {
    const report = run(flowInit(false), { type: "touchdown", t: 30 }, tick(32.5), { type: "report" });
    assert.equal(report.phase, "report");
    assert.equal(report.stamp, null);
    assert.equal(flowFlying(report), false);
    const f = run(report, { type: "retry" });
    assert.deepEqual([f.phase, f.tdT, f.stamp], ["flying", null, null]);
    assert.ok(f.attempt > report.attempt);
  });

  it("restarts from anywhere, the lesson and mid-flight included", () => {
    assert.equal(run(flowInit(true), { type: "retry" }).phase, "flying");
    const mid = flowInit(false);
    const again = run(mid, { type: "retry" });
    assert.equal(again.phase, "flying");
    assert.ok(again.attempt > mid.attempt);
  });

  it("ignores a touchdown or a report out of turn", () => {
    const f = flowInit(true);
    assert.equal(run(f, { type: "touchdown", t: 1 }), f);
    assert.equal(run(f, { type: "report" }), f);
  });
});
