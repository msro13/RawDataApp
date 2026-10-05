// ECAM warnings. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { trimState } from "../integrator";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import { A350_900 } from "../profiles/a350-900";
import { gearNotDown } from "../warnings";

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
