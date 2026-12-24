// What the E/WD reads of the two engines, so that the crew can tell a
// flameout, damage and a fire apart (A320 FCOM PRO-ABN-70; A350 FCTM
// PR-AEP-ENG p.15 to 19: damage is two symptoms or more, EGT over its red
// line, a rotor that does not turn, vibration, oil gone; a flameout is N1,
// N2, EGT and fuel flow running down together). The flight model has the N1
// only: the rest are estimates for the game, shaped on a CFM56-5B's. Pure.
import { DETENT, idleFor, leverThrust, n1ForFraction, thrustRatings } from "../aircraft/engines";
import { isa } from "../world/atmosphere";
import { P } from "./flight";
import type { EfatoWorld } from "./game";
import { otherSide, type Side } from "./technique";

export type Indications = {
  n1: number; // %
  egtC: number;
  n2: number; // %
  ff: number; // kg/h
  oilPsi: number;
  vib: number; // N1 vibration, units
};
// Read as out of limits: EGT over its red line, the oil pressure under its
// own, the vibration over its advisory.
export const EGT_RED_C = 950;
export const OIL_RED_PSI = 13;
export const VIB_ADVISORY = 6;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Turning under its own power, at this N1 (0..1).
function running(n1: number): Indications {
  const x = clamp((n1 - P.n1Idle) / (1 - P.n1Idle), 0, 1);
  return { n1: n1 * 100, egtC: 440 + 480 * x, n2: 60 + 40 * x, ff: 320 + 4200 * x ** 1.3, oilPsi: 28 + 30 * x, vib: 0.4 };
}

// Run down for `s` seconds from `from`: turned by the airflow alone.
function runDown(from: Indications, n1: number, s: number): Indications {
  const to = (a: number, b: number, tau: number) => b + (a - b) * Math.exp(-s / tau);
  return {
    n1: n1 * 100,
    egtC: to(from.egtC, 140, 16),
    n2: to(from.n2, 11, 3.5),
    ff: to(from.ff, 0, 0.7),
    oilPsi: to(from.oilPsi, 16, 3.5),
    vib: to(from.vib, 0.1, 3),
  };
}

export function indications(w: EfatoWorld): Record<Side, Indications> {
  const { f, plan, ecam } = w;
  const live = running(f.liveDead ? 0 : f.s.n1);
  if (!f.dead) return { L: live, R: live };
  const s = f.t - f.dead.t;
  const { n1 } = f.dead;
  const cut = ecam.masterT;
  let dead: Indications;
  if (plan.kind === "FLAMEOUT") {
    dead = runDown(running(0.88), n1, s);
  } else if (plan.kind === "DAMAGE") {
    // It surges as it goes, and the fuel burns on in it until the master.
    const egtC = cut === null ? 860 + 150 * clamp(s / 1.5, 0, 1) : 260 + 750 * Math.exp(-(f.t - cut) / 30);
    const gone = Math.exp(-s / 1.2);
    dead = { n1: n1 * 100, egtC, n2: 4 + 90 * gone, ff: cut === null ? 480 : 0, oilPsi: 50 * gone, vib: 0.4 + 9.5 * clamp(s / 0.6, 0, 1) };
  } else {
    dead = cut === null ? running(n1) : runDown(running(P.n1Idle), n1, f.t - cut);
  }
  return { [plan.side]: dead, [otherSide(plan.side)]: live } as Record<Side, Indications>;
}

// The N1 the levers ask for, %: the white circle on the dials. In their
// gate it is the FLEX take-off's until they have been moved to CL.
export function leverN1(w: EfatoWorld): number {
  const { s } = w.f;
  const r = thrustRatings(P, Math.max(s.vTAS, 0), isa(-s.z).rho);
  const flex = s.flexFrac > 0 && Math.abs(s.thrustCmd - P.leverMct) < DETENT;
  const share = flex ? s.flexFrac : leverThrust(P, Math.max(0, s.thrustCmd), r) / r.toga;
  return n1ForFraction(P, share, idleFor(P, !s.onGround, s.confPos)) * 100;
}
