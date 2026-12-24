// Turns an aircraft state into what the PFD draws.
import {
  characteristicSpeeds,
  isStalled,
  speedTapeSpeeds,
} from "@/sim/aircraft/integrator";
import { eyeUpM, ilsAntennaUpM, radioHeightFt, tailStrikeLimit } from "@/sim/aircraft/gear";
import { driftAngle, groundTrack, noseHeading, verticalSpeed } from "@/sim/aircraft/kinematics";
import { FLAPS_LEVER_CONF, type AircraftProfile } from "@/sim/aircraft/profile";
import { crashCause } from "@/sim/aircraft/warnings";
import type { AircraftState } from "@/sim/aircraft/state";
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "@/sim/units";
import { tasToCas } from "@/sim/world/atmosphere";
import { computeILSAndBird, flightPathAngleDeg, type RunwayILS, groundElevAt } from "@/sim/world/ils";
import { GAME_ILS, GAME_MINIMA, type Minima } from "@/sim/world/runways";
import type { AutoflightOutput } from "@/sim/autoflight/autoflight";
import { fma } from "@/sim/autoflight/fma";
import type { PerfData } from "@/sim/autoflight/types";

import type { FmaBoxes } from "./FMA";
import { NO_EYE, NO_RA, type PfdLive } from "./liveData";
import { lsDisplay } from "./lsDisplay";
import type { PFDData } from "./PFD";

export { dhFlag, raReadout } from "./raReadout";

// accelMs2: the airspeed's rate for the speed trend, smoothed by the caller
// (in turbulence the instantaneous rate jumps); by default the state's.
export function pfdData(
  p: AircraftProfile,
  s: AircraftState,
  ils: RunwayILS = GAME_ILS,
  accelMs2: number = s.vDot,
  minimum: Minima = GAME_MINIMA
): PFDData {
  const altM = -s.z;
  const vCAS = tasToCas(s.vTAS, altM);
  const vsMs = verticalSpeed(s);

  const ilsData = computeILSAndBird(s, ils, ils.runwayCourseRad * R2D, ilsAntennaUpM(p, s));
  const altFt = altM * M_TO_FT;

  return {
    iasKt: vCAS * MS_TO_KT,
    altFt,
    vsFpm: vsMs * MS_TO_FPM,
    headingDeg: noseHeading(s) * R2D,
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
    ...(s.onGround ? {} : p.highLift ? a320TapeSpeeds(p, s, altFt) : speedTapeSpeeds(p, s)),
    // Speed in 10 s at the current acceleration, as the trend arrow shows.
    speedTrendKt: s.onGround ? 0 : accelMs2 * 10 * (vCAS / Math.max(s.vTAS, 1)) * MS_TO_KT,
    crashReason: s.crashed ? crashReason(p, s) : undefined,
    ...ilsData,
    // The deviations as the PFD and the ND show them: on down to the
    // ground, not given up at 200 ft (lsDisplay.ts).
    ...lsDisplay(s, ils, ilsAntennaUpM(p, s)),
    ilsCourseDeg: ils.runwayCourseRad * R2D,
    ...(ils.ident ? { ilsIdent: ils.ident } : {}),
    ...(ils.freqMhz !== undefined ? { ilsFreqMhz: ils.freqMhz } : {}),
    trackDeg: groundTrack(s) * R2D,
    driftDeg: driftAngle(s) * R2D,
    ...radioAltimeterData(p, s, ils, vCAS * MS_TO_KT, minimum),
    // A CAT I's DA (BARO): the altitude's digits turn amber below it.
    ...(p.landingGear && minimum.ref === "BARO" ? { mdaFt: minimum.ft } : {}),
  };
}

// The radio altimeter's indications (profiles that model it): the radio
// height, the DH when the minimum is a radio one (RADIO; a CAT I's BARO DA
// shows no DH flag), and the tail strike pitch limit, shown below 400 ft
// above 50 kt with the thrust levers below FLX/MCT (as the A32NX: not at
// take-off thrust).
function radioAltimeterData(p: AircraftProfile, s: AircraftState, ils: RunwayILS, casKt: number, minimum: Minima) {
  const g = p.landingGear;
  if (!g) return {};
  const raFt = radioHeightFt(p, s, groundElevAt(ils, s.x, s.y));
  const tailStrike = raFt !== null && raFt <= 400 && casKt >= 50 && s.thrustCmd < p.leverMct - 0.05;
  return {
    raFt,
    ...(minimum.ref === "RADIO" ? { dhFt: minimum.ft } : {}),
    ...(tailStrike ? { tailStrikeDeg: tailStrikeLimit(g) * R2D } : {}),
  };
}

// The PFD's moving parts (see live.ts), as pfdData and autoflightData give
// them, cheap enough for every frame; headingDeg is the state's heading
// unwrapped by the caller.
// The radio height over the ground under the aircraft, the eyes' height
// over the runway (the windshield's frame), on the game's runway.
export function pfdLive(
  s: AircraftState,
  headingDeg: number,
  out?: AutoflightOutput,
  p?: AircraftProfile,
  ils: RunwayILS = GAME_ILS
): PfdLive {
  const bars = out && fdBars(out);
  const fpd = out && fpdOrders(out);
  const raFt = p?.landingGear ? radioHeightFt(p, s, groundElevAt(ils, s.x, s.y)) : null;
  const eyeM = p ? eyeUpM(p, s) : null;
  const casKt = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
  return {
    simSeconds: 0,
    taxiSeconds: 0,
    pitchDeg: s.theta * R2D,
    bankDeg: s.phi * R2D,
    headingDeg,
    iasKt: casKt,
    stbyKt: casKt,
    altFt: -s.z * M_TO_FT,
    vsFpm: verticalSpeed(s) * MS_TO_FPM,
    fpaDeg: flightPathAngleDeg(s),
    driftDeg: driftAngle(s) * R2D,
    fdPitchDeg: bars?.pitchDeg ?? 0,
    fdBankDeg: bars?.bankDeg ?? 0,
    fpdFpaDeg: fpd?.fpaDeg ?? 0,
    fpdBankDeg: fpd?.bankDeg ?? 0,
    fdYaw: out?.rollout?.steer ?? 0,
    slipDeg: 0,
    northM: s.x,
    eastM: s.y,
    raFt: raFt ?? NO_RA,
    eyeFt: eyeM === null ? NO_EYE : (-s.z - ils.thresholdElevation_m + eyeM) * M_TO_FT,
  };
}

// The flight director's bars show in HDG-V/S; in TRK-FPA the FPV shows,
// with the flight path director for the FD's orders (FCTM NO-110 p.160:
// "FPV with FPD for FPA guidance").
function fdBars(out: AutoflightOutput) {
  return out.fd && !out.af.fcu.trkFpa ? out.fd : undefined;
}
function fpdOrders(out: AutoflightOutput) {
  return out.fd && out.af.fcu.trkFpa ? out.fd : undefined;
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
const crashReason = (p: AircraftProfile, s: AircraftState): string => crashCause(p, s);

// A newly engaged mode is boxed white on the FMA for 10 s.
const FMA_BOX_S = 10;
type Column = keyof FmaBoxes;
const COLUMNS: Column[] = ["thrust", "vertical", "lateral"];
// Each column's mode and since when it shows (s).
export type FmaMemory = Record<Column, { text: string; since: number }>;

// What the PFD shows of the autoflight at time t (s): the FMA with its new
// modes boxed, the flight director bars (HDG-V/S; in TRK-FPA the FPV
// shows), the FCU's selected heading or track, and the speed target
// (managed or selected).
export function autoflightData(
  out: AutoflightOutput,
  s: AircraftState,
  perf: PerfData,
  memory: FmaMemory | null,
  t: number
): { data: Partial<PFDData>; memory: FmaMemory } {
  const f = fma(out.af, s, perf);
  const texts: Record<Column, string> = {
    thrust: f.thrust.join(" "),
    vertical: f.common ?? f.vertical,
    lateral: f.common ?? f.lateral,
  };
  const next = {} as FmaMemory;
  const fmaBoxes = {} as FmaBoxes;
  for (const c of COLUMNS) {
    const was = memory?.[c];
    // Modes showing at the start are not new.
    next[c] = was && was.text === texts[c] ? was : { text: texts[c], since: memory ? t : -Infinity };
    fmaBoxes[c] = texts[c] !== "" && t - next[c].since < FMA_BOX_S;
  }
  const trkFpa = out.af.fcu.trkFpa;
  const bars = fdBars(out);
  const fpd = fpdOrders(out);
  return {
    data: {
      fma: f,
      fmaBoxes,
      flashOn: Math.floor(t * 2) % 2 === 0,
      fdPitchDeg: bars?.pitchDeg,
      fdBankDeg: bars?.bankDeg,
      fpdFpaDeg: fpd?.fpaDeg,
      fpdBankDeg: fpd?.bankDeg,
      fdYaw: out.rollout?.steer,
      selTrackDeg: out.af.fcu.headingDeg,
      selAltFt: out.af.fcu.altitudeFt,
      birdOn: trkFpa,
      speedTargetKt: out.speed?.kt,
      speedTargetManaged: out.speed?.managed,
    },
    memory: next,
  };
}
