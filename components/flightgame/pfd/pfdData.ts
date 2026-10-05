// Turns an aircraft state into what the PFD draws.
import { isStalled, speedTapeSpeeds } from "@/sim/aircraft/integrator";
import type { AircraftProfile } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "@/sim/units";
import { tasToCas } from "@/sim/world/atmosphere";
import { computeILSAndBird, defaultILS, type RunwayILS } from "@/sim/world/ils";

import type { PFDData } from "./PFD";

export function pfdData(
  p: AircraftProfile,
  s: AircraftState,
  ils: RunwayILS = defaultILS
): PFDData {
  const altM = -s.z;
  const vCAS = tasToCas(s.vTAS, altM);
  const vsMs = s.vTAS * Math.sin(s.gamma);

  const ilsData = computeILSAndBird(s, ils, ils.runwayCourseRad * R2D);

  return {
    iasKt: vCAS * MS_TO_KT,
    altFt: altM * M_TO_FT,
    vsFpm: vsMs * MS_TO_FPM,
    headingDeg: s.psi * R2D,
    pitchDeg: s.theta * R2D,
    bankDeg: s.phi * R2D,
    thrustPct: s.thrustPct * 100,
    n1Pct: s.n1 * 100,
    thrustLever: s.thrustCmd,
    stalled: isStalled(p, s),
    onGround: s.onGround,
    crashed: s.crashed,
    thrustLock: s.thrustLock,
    speedBrakes: s.speedBrakes,
    lowEnergy: s.lowEnergy,
    ...(s.onGround ? {} : speedTapeSpeeds(p, s)),
    ...ilsData,
    ilsCourseDeg: ils.runwayCourseRad * R2D,
  };
}
