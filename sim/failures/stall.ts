// STALL RECOVERY (FCOM PRO-ABN-10 p.54; QRH 80.08A p.109; FCTM AO-020
// p.246), the user's choices of 8 Dec 2026: on radar vectors in cloud, the
// flight controls in alternate law after a failure (no α-prot, no α-floor:
// the A320 can stall), the A/THR off and the thrust left at idle in a
// turn, the speedbrakes out: the speed decays, the stall warning sounds
// (STALL, STALL and the cricket) and the aircraft stalls past CLmax
// (sim/aircraft/integrator.ts, the profile's StallSpec). Pure.
import { aeroAt } from "../aircraft/aero";
import { trimState } from "../aircraft/integrator";
import type { AircraftProfile } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import { characteristicSpeeds } from "../aircraft/speeds";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameAutoflight, gameStartPlan, type GameStart } from "../headless/scenarios";
import { D2R, R2D } from "../units";
import { isa } from "../world/atmosphere";

// ---- The drill's start: vectors, alternate law ----

// 16 NM out on a 30° intercept from the right, at 5,000 ft and 185 kt,
// clean, in a 20° turn, the levers at idle, the speedbrakes half out.
export const STALL_START: GameStart = { distNm: 16, angleDeg: 30, side: "R" };
export const STALL_ALT_FT = 5000;
export const STALL_CAS_KT = 185;
export const STALL_BANK_DEG = 20;
export const STALL_SPEEDBRAKE = 0.5;

export function stallStartState(p: AircraftProfile = A320CEO_CFM56): AircraftState {
  const plan = gameStartPlan(STALL_START);
  const trimmed = trimState(p, {
    altFt: STALL_ALT_FT,
    casKt: STALL_CAS_KT,
    mass: p.initMass,
    headingDeg: plan.headingDeg,
  }).state;
  return {
    ...plan.state,
    ...trimmed,
    x: plan.state.x,
    y: plan.state.y,
    phi: STALL_BANK_DEG * D2R,
    speedbrakeLever: STALL_SPEEDBRAKE,
    speedbrakePos: STALL_SPEEDBRAKE,
    thrustCmd: 0,
    spoilersArmed: false,
    gammaRef: 0,
  };
}

// The autoflight as alternate law leaves it: the AP off, the FDs off, the
// A/THR off; the FCU set for the vectors (heading, 5,000 ft).
export function stallAutoflight(): {
  af: AutoflightState;
  ctx: AutoflightContext;
} {
  const { af, ctx } = gameAutoflight(STALL_START);
  const plan = gameStartPlan(STALL_START);
  return {
    af: {
      ...af,
      fcu: {
        ...af.fcu,
        trkFpa: false,
        headingDeg: plan.headingDeg,
        altitudeFt: STALL_ALT_FT,
      },
      ap1: false,
      ap2: false,
      fd1: false,
      fd2: false,
      athr: "OFF",
      locArmed: false,
      gsArmed: false,
    },
    ctx,
  };
}

// ---- The stall warning ----

// In alternate law the warning is set at 1.03 VS1g (FCTM OP-020 p.36):
// the α of the stall's CL over 1.03², the configuration's and the
// speedbrakes' (they lower CLmax).
export const STALL_WARN_FACTOR = 1.03;

// The stall warning's speed at 1 g (VSW): in alternate law the speed
// scale's red and black barber pole tops out there, in place of α-prot's
// and α-max's strips.
export const vswKt = (p: AircraftProfile, s: AircraftState): number => STALL_WARN_FACTOR * characteristicSpeeds(p, s).vs1gKt;

export function stallWarnAlpha(p: AircraftProfile, s: AircraftState): number {
  const ae = aeroAt(p, s, s.vTAS / isa(-s.z).a);
  return ae.alpha0 + ae.clStall / (STALL_WARN_FACTOR * STALL_WARN_FACTOR) / ae.cla;
}

// The stall's own α (the configuration's CLmax).
export function stallAlpha(p: AircraftProfile, s: AircraftState): number {
  const ae = aeroAt(p, s, s.vTAS / isa(-s.z).a);
  return ae.alpha0 + ae.clStall / ae.cla;
}

export const stallWarning = (p: AircraftProfile, s: AircraftState) => !s.onGround && s.alpha >= stallWarnAlpha(p, s);

// The stall's buffet, 0 to 1: from the warning's α, full 3° on (an
// estimate). Only for a profile that can stall (the A320's StallSpec): its
// normal law stops short of the warning's α.
export const BUFFET_SPAN_DEG = 3;
export function stallBuffet(p: AircraftProfile, s: AircraftState): number {
  if (!p.stall || s.onGround || s.crashed) return 0;
  const over = (s.alpha - stallWarnAlpha(p, s)) * R2D;
  return Math.max(0, Math.min(1, over / BUFFET_SPAN_DEG));
}
