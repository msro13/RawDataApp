// Tests for the headless runner. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runScenario, traceToCsv } from "../runner";
import { SCENARIOS } from "../scenarios";

const scenario = SCENARIOS["a350-ils-hands-off"];

describe("headless runner", () => {
  it("samples the trace at the requested rate over the whole run", () => {
    const { trace } = runScenario(scenario, { sampleEveryS: 0.5 });
    assert.equal(trace.length, scenario.durationS * 2 + 1);
    assert.equal(trace[0].t, 0);
    assert.ok(Math.abs(trace[trace.length - 1].t - scenario.durationS) < 1e-9);
  });

  it("records the scenario's events in time order", () => {
    const { events } = runScenario(scenario);
    const gs = events.filter((e) => e.type === "glideslope-centred");
    assert.equal(gs.length, 1);
    const dme = gs[0].data?.dmeNm as number;
    assert.ok(Math.abs(dme - 9.3) < 0.3, `centred at ${dme} NM`);
    for (let k = 1; k < events.length; k++) assert.ok(events[k].t >= events[k - 1].t);
  });

  it("is deterministic: two runs end in the same state, gusts and turbulence included", () => {
    assert.deepEqual(runScenario(scenario).final, runScenario(scenario).final);
    const windy = SCENARIOS["a320-game-crosswind"];
    assert.deepEqual(runScenario(windy).final, runScenario(windy).final);
  });

  it("writes a CSV with one header and one line per sample", () => {
    const { trace } = runScenario(scenario, { sampleEveryS: 10 });
    const lines = traceToCsv(trace).trim().split("\n");
    assert.equal(lines[0], "t,northM,eastM,altFt,casKt,vsFpm,pitchDeg,bankDeg,headingDeg,trackDeg,gsKt,n1Pct,lever,onGround");
    assert.equal(lines.length, trace.length + 1);
  });
});
