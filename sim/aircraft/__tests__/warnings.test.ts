// ECAM warnings. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { characteristicSpeeds, trimState } from "../integrator";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import { A350_900 } from "../profiles/a350-900";
import { gearNotDown, overspeedWarning } from "../warnings";
import { casToTas } from "../../world/atmosphere";
import { KT_TO_MS } from "../../units";

// Gear up at 600 ft on a 3° path in CONF 2, levers above idle.
const base = {
  ...trimState(P, { altFt: 600, casKt: 160, conf: "2", gearDown: false, gammaDeg: -3 }).state,
  thrustCmd: 0.3,
};

describe("L/G GEAR NOT DOWN", () => {
  it("is quiet with the levers above idle and the flaps lever in 2", () => {
    assert.equal(gearNotDown(P, base, 600), false);
  });

  it("triggers below 750 ft with the levers at idle or the flaps lever in 3 or FULL", () => {
    assert.equal(gearNotDown(P, { ...base, thrustCmd: 0 }, 600), true);
    assert.equal(gearNotDown(P, { ...base, flapsLever: 3 }, 600), true);
    assert.equal(gearNotDown(P, { ...base, flapsLever: 4 }, 600), true);
  });

  it("stays quiet above 750 ft, with the gear down and locked, and on the ground", () => {
    assert.equal(gearNotDown(P, { ...base, thrustCmd: 0 }, 800), false);
    assert.equal(gearNotDown(P, { ...base, thrustCmd: 0, gearPos: 1, gearDown: true }, 600), false);
    assert.equal(gearNotDown(P, { ...base, thrustCmd: 0, gearPos: 0.5, gearDown: true }, 600), true);
    assert.equal(gearNotDown(P, { ...base, thrustCmd: 0, onGround: true }, 0), false);
  });

  it("does not exist on a profile without a gear system", () => {
    const s = { ...trimState(A350_900, { altFt: 600, casKt: 160 }).state, thrustCmd: 0, gearPos: 0 };
    assert.equal(gearNotDown(A350_900, s, 600), false);
  });
});

describe("VFE as the slats and flaps travel", () => {
  // Clean at 5,000 ft with the gear up, the slats and flaps part way out
  // of CONF 1 (VFE 230 kt): VMO stands in for clean.
  const at = (confPos: number, casKt: number) => ({
    ...trimState(P, { altFt: 5_000, casKt: 250 }).state,
    confPos,
    confTarget: 0,
    flapsLever: 0,
    vTAS: casToTas(casKt * KT_TO_MS, 5_000 * 0.3048),
  });

  it("moves VMAX gradually from one configuration's placard to the next", () => {
    const vmax = (confPos: number) => characteristicSpeeds(P, at(confPos, 250)).vmaxKt;
    assert.equal(vmax(1), 230);
    assert.ok(Math.abs(vmax(0.5) - (230 + P.vmoKt) / 2) < 1e-9, `${vmax(0.5)}`);
    assert.ok(vmax(0.25) > vmax(0.5) && vmax(0.75) < vmax(0.5));
    assert.equal(vmax(0), P.vmoKt);
  });

  it("warns OVER SPEED against the same moving limit", () => {
    const limit = (230 + P.vmoKt) / 2;
    assert.equal(overspeedWarning(P, at(0.5, limit + 3), false), null);
    assert.deepEqual(overspeedWarning(P, at(0.5, limit + 5), false), { limit: "VFE", value: "290", kt: limit });
  });
});
