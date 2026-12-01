// The A320's low-energy warning (SPEED SPEED SPEED) as the FAC computes it
// (FCOM DSC-22_40; the examples in FCTM SI-010 p.310 and OP-020 p.43,
// docs/extracts/systems/speeds.md): below VLS by an amount the flight path
// angle and the deceleration set, in CONF 2 or more between 100 and
// 2,000 ft RA, inhibited at TOGA and by α-floor. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { KT_TO_MS } from "../../units";
import { casToTas } from "../../world/atmosphere";
import { characteristicSpeeds, step, trimState } from "../integrator";
import { lowEnergyThresholdKt } from "../profile";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";

const LAW = P.lowEnergy!.fcom!;

describe("low energy: the FAC's threshold", () => {
  it("matches the FCOM's examples at 1 kt/s: about VLS − 7/8 on −3°, VLS − 1/2 on −4°", () => {
    const at3 = lowEnergyThresholdKt(LAW, 130, -3, 1);
    const at4 = lowEnergyThresholdKt(LAW, 130, -4, 1);
    assert.ok(at3 >= 130 - 8 && at3 <= 130 - 7, `${at3}`);
    assert.ok(at4 >= 130 - 2 && at4 <= 130 - 1, `${at4}`);
  });

  it("comes earlier as the deceleration grows, later as it eases, and never above VLS", () => {
    assert.ok(lowEnergyThresholdKt(LAW, 130, -3, 2) > lowEnergyThresholdKt(LAW, 130, -3, 1));
    assert.ok(lowEnergyThresholdKt(LAW, 130, -3, 0) < lowEnergyThresholdKt(LAW, 130, -3, 1));
    assert.equal(lowEnergyThresholdKt(LAW, 130, -6, 3), 130);
  });
});

describe("low energy: in the flight model", () => {
  // CONF FULL, gear down, on a path of gammaDeg at heightFt (ground at sea
  // level), at VLS − belowKt, decelerating at decelKtS (already smoothed).
  function at(o: { belowKt: number; gammaDeg?: number; heightFt?: number; decelKtS?: number; conf?: "1" | "2" | "FULL" }) {
    const heightFt = o.heightFt ?? 1000;
    const trim = trimState(P, { altFt: heightFt, casKt: 140, conf: o.conf ?? "FULL", gearDown: true, gammaDeg: o.gammaDeg ?? -3 });
    const vls = characteristicSpeeds(P, trim.state).vlsKt;
    const decel = o.decelKtS ?? 0;
    const s: AircraftState = {
      ...trim.state,
      vTAS: casToTas((vls - o.belowKt) * KT_TO_MS, heightFt * 0.3048),
      vDot: -decel * KT_TO_MS,
      leDecelKtS: decel,
    };
    return { s, lever: trim.lever };
  }
  const warns = (o: Parameters<typeof at>[0], lever?: number) => {
    const { s, lever: trimLever } = at(o);
    return step(P, s, { stickX: 0, stickY: 0, thrust: lever ?? trimLever }, 1 / 60, { groundElevM: 0 }).lowEnergy;
  };

  it("on −3° at 1 kt/s: quiet at VLS − 6, sounding at VLS − 9", () => {
    assert.equal(warns({ belowKt: 6, decelKtS: 1 }), false);
    assert.equal(warns({ belowKt: 9, decelKtS: 1 }), true);
  });

  it("steeper, earlier: on −4° at 1 kt/s it sounds at VLS − 3", () => {
    assert.equal(warns({ belowKt: 3, gammaDeg: -3, decelKtS: 1 }), false);
    assert.equal(warns({ belowKt: 3, gammaDeg: -4, decelKtS: 1 }), true);
  });

  it("not at TOGA, not in CONF 1, not below 100 ft nor above 2,000 ft RA", () => {
    const deep = { belowKt: 12, decelKtS: 1 };
    assert.equal(warns(deep), true);
    assert.equal(warns(deep, 1), false, "TOGA");
    assert.equal(warns({ ...deep, conf: "1" }), false, "CONF 1");
    assert.equal(warns({ ...deep, heightFt: 80 }), false, "below 100 ft");
    assert.equal(warns({ ...deep, heightFt: 2_200 }), false, "above 2,000 ft");
  });

  it("whatever the thrust: above half thrust it still sounds (no thrust condition in the FCOM)", () => {
    assert.equal(warns({ belowKt: 12, decelKtS: 1 }, 0.6), true);
  });
});
