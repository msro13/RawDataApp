// The flight game's start positions, chosen on its setup screen: where the
// aircraft is, where it heads, and how it is configured for the distance.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { confIndex } from "../../aircraft/aero";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { NM_TO_M, R2D } from "../../units";
import { computeILSAndBird, defaultILS, runwayFrame } from "../../world/ils";
import { INTERCEPT_LEAD_NM, gameStartPlan, type GameStart } from "../scenarios";

const plan = (distNm: number, angleDeg = 0, side: GameStart["side"] = "R") =>
  gameStartPlan({ distNm, angleDeg, side });
const ilsOf = (s: ReturnType<typeof plan>["state"]) =>
  computeILSAndBird(s, defaultILS, defaultILS.runwayCourseRad * R2D);

describe("flight game start", () => {
  it("established: on the localizer at the chosen distance, heading the course", () => {
    for (const d of [2, 7, 10, 20]) {
      const p = plan(d);
      const f = runwayFrame(p.state, defaultILS);
      assert.ok(Math.abs(f.along_m / NM_TO_M - d) < 1e-6, `${d} NM: ${f.along_m / NM_TO_M}`);
      assert.ok(Math.abs(f.cross_m) < 1e-6);
      assert.equal(p.headingDeg, 90);
    }
  });

  it("3,000 ft or the glideslope, whichever is lower; on the glideslope it descends on it", () => {
    const far = plan(12);
    assert.equal(far.altFt, 3000);
    assert.equal(far.onGlideslope, false);
    const near = plan(3);
    assert.ok(near.altFt < 1100 && near.altFt > 900, `${near.altFt} ft`);
    assert.equal(near.onGlideslope, true);
    assert.ok(Math.abs(ilsOf(near.state).gsNorm) < 0.05, `G/S ${ilsOf(near.state).gsNorm}`);
    assert.ok(Math.abs(near.state.gamma * R2D + 3) < 0.01, `path ${near.state.gamma * R2D}°`);
  });

  it("joining at an angle: starts the lead before the intercept point, heading to join there", () => {
    for (const side of ["L", "R"] as const) {
      const p = plan(10, 30, side);
      assert.equal(p.headingDeg, side === "R" ? 60 : 120);
      const f = runwayFrame(p.state, defaultILS);
      // From the right (seen inbound) the runway is to the aircraft's left.
      const offNm = (side === "R" ? -1 : 1) * INTERCEPT_LEAD_NM * Math.sin(30 / R2D);
      assert.ok(Math.abs(f.cross_m / NM_TO_M - offNm) < 1e-6, `cross ${f.cross_m / NM_TO_M}`);
      // Flying straight on, it crosses the centreline 10 NM out.
      const along = f.along_m / NM_TO_M - INTERCEPT_LEAD_NM * Math.cos(30 / R2D);
      assert.ok(Math.abs(along - 10) < 1e-6, `joins ${along} NM out`);
      assert.equal(p.altFt, 3000);
      assert.ok(Math.abs(p.state.gamma) < 1e-9, "level to the intercept");
    }
  });

  it("configured for the distance: clean far out, landing configuration inside 4 NM, each below VFE", () => {
    const expected: [number, string, boolean][] = [
      [15, "0", false],
      [9, "1", false],
      [7, "2", false],
      [5, "3", true],
      [3, "FULL", true],
    ];
    for (const [d, conf, gear] of expected) {
      const p = plan(d);
      assert.equal(p.conf, conf, `${d} NM`);
      assert.equal(p.gearDown, gear, `${d} NM gear`);
      assert.equal(p.state.gearPos, gear ? 1 : 0);
      const index = confIndex(P, p.conf);
      if (index > 0) {
        const vfe = P.highLift!.configs[index - 1].vfeKt;
        assert.ok(p.casKt < vfe, `CONF ${conf} at ${p.casKt} kt (VFE ${vfe})`);
      }
    }
    const vapp = plan(3).casKt;
    assert.ok(vapp > 125 && vapp < 150, `VAPP ${vapp} kt`);
  });
});
