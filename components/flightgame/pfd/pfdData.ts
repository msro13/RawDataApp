// Turns an aircraft state into what the PFD draws.
import {
  characteristicSpeeds,
  isStalled,
  speedTapeSpeeds,
} from "@/sim/aircraft/integrator";
import { driftAngle, groundTrack, verticalSpeed } from "@/sim/aircraft/kinematics";
import { FLAPS_LEVER_CONF, type AircraftProfile } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import { D2R, M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "@/sim/units";
import { tasToCas } from "@/sim/world/atmosphere";
import { computeILSAndBird, defaultILS, type RunwayILS } from "@/sim/world/ils";

import type { PFDData } from "./PFD";

// accelMs2: the airspeed's rate for the speed trend, smoothed by the caller
// (in turbulence the instantaneous rate jumps); by default the state's.
export function pfdData(
  p: AircraftProfile,
  s: AircraftState,
  ils: RunwayILS = defaultILS,
  accelMs2: number = s.vDot
): PFDData {
  const altM = -s.z;
  const vCAS = tasToCas(s.vTAS, altM);
  const vsMs = verticalSpeed(s);

  const ilsData = computeILSAndBird(s, ils, ils.runwayCourseRad * R2D);
  const altFt = altM * M_TO_FT;

  return {
    iasKt: vCAS * MS_TO_KT,
    altFt,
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
    ...(s.onGround ? {} : p.highLift ? a320TapeSpeeds(p, s, altFt) : speedTapeSpeeds(p, s)),
    // Speed in 10 s at the current acceleration, as the trend arrow shows.
    speedTrendKt: s.onGround ? 0 : accelMs2 * 10 * (vCAS / Math.max(s.vTAS, 1)) * MS_TO_KT,
    crashReason: s.crashed ? crashReason(p, s) : undefined,
    ...ilsData,
    ilsCourseDeg: ils.runwayCourseRad * R2D,
    trackDeg: groundTrack(s) * R2D,
    driftDeg: driftAngle(s) * R2D,
  };
}

// A320 speed scale: VMAX includes VFE and VLE; green dot clean, S with the
// flaps lever in 1, F in 2 and 3, and the next position's VFE below
// 15,000 ft.
function a320TapeSpeeds(p: AircraftProfile, s: AircraftState, altFt: number) {
  const c = characteristicSpeeds(p, s);
  const lever = FLAPS_LEVER_CONF[s.flapsLever];
  return {
    vlsKt: c.vlsKt,
    vAlphaProtKt: c.vAlphaProtKt,
    vAlphaMaxKt: c.vAlphaMaxKt,
    vmaxKt: c.vmaxKt,
    greenDotKt: lever === "0" ? c.greenDotKt : undefined,
    sKt: lever === "1" ? c.sKt : undefined,
    fKt: lever === "2" || lever === "3" ? c.fKt : undefined,
    vfeNextKt: altFt < 15_000 ? c.vfeNextKt : undefined,
  };
}

// Why the touchdown counted as a crash (the model does not keep the sink
// rate).
function crashReason(p: AircraftProfile, s: AircraftState): string {
  if (s.gearPos < 1) return "GEAR NOT DOWN";
  if (Math.abs(s.phi) > p.crashBankDeg * D2R) return "WING STRIKE";
  return "HARD LANDING";
}
