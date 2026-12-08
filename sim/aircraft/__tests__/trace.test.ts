// The flight models' traces, hashed: the A350's must stay bit-for-bit as
// they are (CLAUDE.md), and the A320's normal law with them while its
// alternate law and stall are added (the STALL RECOVERY drill). Each
// sequence runs through the integrator alone, every state's numbers
// hashed in order. A change that moves a hash on purpose (the A320 only)
// updates it here, with the reason in its commit.
//
// Run with: npm run test:physics
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";

import { runScenario } from "../../headless/runner";
import { SCENARIOS } from "../../headless/scenarios";
import { initialState, step, type Inputs } from "../integrator";
import type { AircraftProfile } from "../profile";
import { A320CEO_CFM56 } from "../profiles/a320ceo-cfm56";
import { A350_900 } from "../profiles/a350-900";
import type { AircraftState } from "../state";

const DT = 1 / 60;
const hash = (states: readonly AircraftState[]) => {
  const h = createHash("sha256");
  for (const s of states) h.update(JSON.stringify(s));
  return h.digest("hex").slice(0, 16);
};

// Hand flown from the profile's start: a pull to full back stick (α-prot
// and α-floor), held; a push out of it; a 60° bank; idle, then TOGA; the
// gear and the speedbrakes where the profile has them.
function handFlown(p: AircraftProfile): AircraftState[] {
  let s = initialState(p);
  const out: AircraftState[] = [];
  const at = (t: number): Inputs => {
    if (t < 5) return { stickX: 0, stickY: 0, thrust: s.thrustCmd };
    if (t < 30) return { stickX: 0, stickY: 1, thrust: 0 };
    if (t < 36) return { stickX: 0, stickY: -1, thrust: 0.6 };
    if (t < 45) return { stickX: t < 38 ? 1 : 0, stickY: 0.3, thrust: 0.6 };
    if (t < 52) return { stickX: t < 47 ? -1 : 0, stickY: 0, thrust: 0, speedbrakeLever: 1 };
    return { stickX: 0, stickY: 0.5, thrust: 1, speedbrakeLever: 0, flapsLever: 1, gearDown: true };
  };
  for (let k = 0; k < 70 / DT; k++) {
    s = step(p, s, at(k * DT), DT);
    out.push(s);
  }
  return out;
}

describe("flight model traces", () => {
  it("the A350 flies its sequence bit for bit as before", () => {
    assert.equal(hash(handFlown(A350_900)), "5cf0e5fd6d4cbb10");
  });
  it("the A350's ILS scenario, bit for bit", () => {
    const r = runScenario(SCENARIOS["a350-ils-hands-off"], { sampleEveryS: 0.1 });
    assert.equal(hash([r.final]) + createHash("sha256").update(JSON.stringify(r.trace)).digest("hex").slice(0, 8), "7b4c742b9654263a2f43a434");
  });
  it("the A320's normal law flies its sequence as before", () => {
    assert.equal(hash(handFlown(A320CEO_CFM56)), "2f82a5d661b7d725");
  });
});
