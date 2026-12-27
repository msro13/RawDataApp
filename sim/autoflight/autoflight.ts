// Autoflight for the A320 family: flight guidance (AP/FD modes, their
// engagement, captures and reversions) and the autothrust. Each step reads
// the aircraft and the crew's levers and sidestick, and returns the orders
// for the flight model (Inputs.ap and Inputs.athr) and the flight director.
//
// The crew acts only through commands (sim/content/schema.ts): FCU knobs
// ({ fcu, action, value }) and pushbuttons ({ press: control id }).
import { ilsAntennaUpM, radioHeightOr } from "../aircraft/gear";
import { DETENT } from "../aircraft/engines";
import { sideslipBank } from "../aircraft/kinematics";
import type { Env } from "../aircraft/integrator";
import type { AircraftProfile } from "../aircraft/profile";
import { characteristicSpeeds, type CharacteristicSpeeds } from "../aircraft/speeds";
import type { AircraftState } from "../aircraft/state";
import type { Command } from "../content/schema";
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { isa, tasToCas } from "../world/atmosphere";
import type { RunwayILS } from "../world/ils";
import { windComponents } from "../world/wind";
import {
  altHoldVsFpm,
  athrForSpeed,
  bankForLoc,
  bankForTrack,
  captureBandFt,
  captureVsFpm,
  gammaForGlideslope,
  gammaForSpeed,
  gammaForVs,
  ilsGeometry,
  K_LOC,
  locTrackDeg,
  MAX_G,
  MAX_G_SPEED,
  MAX_G_SRS,
  nzForPath,
  rollRateForBank,
  vappTargetKt,
  wrap180,
  type IlsGeometry,
} from "./laws";
import { approachMode, capabilityStep } from "./capability";
import type { AutoflightState, Fcu, FlightPhase, PerfData, VerticalMode } from "./types";

// Control ids of the autoflight pushbuttons, as the panel maps name them.
export const AF_CONTROLS = {
  AP1: "GLARE.FCU.AP1",
  AP2: "GLARE.FCU.AP2",
  ATHR: "GLARE.FCU.ATHR",
  LOC: "GLARE.FCU.LOC",
  APPR: "GLARE.FCU.APPR",
  SPD_MACH: "GLARE.FCU.SPD_MACH",
  TRK_FPA: "GLARE.FCU.HDG_TRK",
  FD1: "GLARE.EFIS_L.FD",
  FD2: "GLARE.EFIS_R.FD",
  ATHR_DISC: "PED.ENG.ATHR_DISC", // instinctive disconnect on the thrust levers
  AP_DISC: "SIDE.SIDESTICK.AP_DISC", // takeover pushbutton on the sidesticks
} as const;

export type AutoflightContext = {
  perf: PerfData;
  env: Env; // ground elevation: heights are above it
  ils?: RunwayILS; // the ILS tuned for LOC and G/S
  // The CAS the FMGC reads from its ADR where a failure makes it differ
  // from the true one (the UNRELIABLE SPEED drill's PF's side's ADR,
  // sim/failures/airdata.ts); absent: the true CAS.
  adrCasKt?: number;
};

// What the crew is doing with the levers and the sidestick this step.
export type CrewControls = { lever: number; stickX: number; stickY: number };

export type AutoflightOutput = {
  af: AutoflightState;
  ap?: { nz: number; rollRate: number }; // autopilot orders
  athr?: number; // autothrust demand, fraction of TOGA
  // The A/THR disconnected this step: TOGA LK ends (Inputs.athrOff).
  athrOff?: boolean;
  // Flight director targets: the pitch and bank (HDG-V/S's bars), and the
  // flight path angle (TRK-FPA's flight path director).
  fd?: { pitchDeg: number; bankDeg: number; fpaDeg: number };
  // ROLL OUT: the nose-wheel steering the AP orders (the stick's −1..1,
  // right +), and the yaw bar the FDs show for it.
  rollout?: { steer: number };
  // FLARE, in an autoland: the rudder that aligns the nose with the
  // runway (Inputs.rudder, −1..1, right +), profiles with a rudder.
  rudder?: number;
  // The PFD's speed target: magenta when managed (SRS too), cyan when
  // selected, where the FMGC and FCU put it (the guidance keeps to VLS–VMAX).
  speed?: { kt: number; managed: boolean };
};

// The speed trend's smoothing, s (the PFD's trend arrow uses the same).
const SPEED_TREND_TAU_S = 1.5;
// The ADIRS's headwind for the ground speed mini, smoothed over this long
// so that the target follows the gusts but not each eddy of turbulence
// (estimate: the FCTM's "instantaneous wind", filtering not stated).
const GS_MINI_WIND_TAU_S = 1;
// Approach phase: below this radio height the VAPP and wind entries are
// memorised (FCOM DSC-22_30, APPROACH, SPEED CONTROL).
const APPR_MEMO_FT = 700;
// Go-around SRS: the speed at engagement or VAPP, whichever is higher, at
// most VLS + 25 kt with both engines (FCOM DSC-22_30, GO AROUND).
const SRS_GA_MAX_ABOVE_VLS_KT = 25;
// A stick deflection beyond this disconnects the autopilot.
const STICK_OVERRIDE = 0.5;
// The autopilot engages from this long after lift-off and above this height.
const AP_AFTER_LIFTOFF_S = 5;
const AP_MIN_HEIGHT_FT = 100;
// G/S* engages on the beam, within this of it, whichever way the aircraft
// is going (decided 20 Nov 2026, the user: the FMA stayed in V/S on the
// glideslope). Flown parallel to the beam a little above or below it, as
// the basic V/S mode holds the moment's rate, the aircraft never converges
// on it, so the converging test alone never captured it; the localizer has
// the same rule within 30 m of the centreline.
const GS_ON_BEAM_DEG = 0.1;
// The autoland (FCOM PRO-NOR-SRP-01-70 p.678-681, docs/extracts/systems/
// fmgs-inflight.md): LAND at 400 ft RA with LOC and G/S engaged; FLARE
// between 50 and 40 ft (the profile's FlareSpec.autoland; the A350 of the
// game 15 ft higher), its height the sink rate's over tauS (an
// exponential flare: the sink rate eased in proportion to the height, to
// sinkFps at the touchdown; estimates, tuned on the headless runs);
// the A/THR's IDLE about 30 ft; ROLL OUT on the runway, the AP steering the
// nose wheel to the centreline until it is disconnected, or the heading
// is 20° off the runway's.
export const LAND_RA_FT = 400;
const AUTOLAND = { raFt: [40, 50], tauS: 3.75, sinkFps: 2 } as const; // a profile without a flare law
export const IDLE_RA_FT = 30;
const ROLLOUT_MAX_OFF_DEG = 20;
// Nose-wheel steering in ROLL OUT, as the stick's left and right: per
// metre off the centreline and per degree off its course.
const ROLLOUT_K_CROSS = 0.03;
const ROLLOUT_K_HDG = 0.2;
const LANDING_MODES: readonly VerticalMode[] = ["LAND", "FLARE", "ROLL OUT"];
export const inLandingMode = (af: AutoflightState) => af.vertical !== null && LANDING_MODES.includes(af.vertical);

export function initialAutoflight(fcu: Partial<Fcu> = {}): AutoflightState {
  return {
    t: 0,
    fcu: {
      speedManaged: true,
      speedKt: 250,
      machMode: false,
      mach: 0.78,
      headingDeg: 0,
      altitudeFt: 5000,
      vsFpm: 0,
      fpaDeg: 0,
      trkFpa: false,
      ...fcu,
    },
    ap1: false,
    ap2: false,
    fd1: true,
    fd2: true,
    athr: "OFF",
    vertical: null,
    lateral: null,
    locArmed: false,
    gsArmed: false,
    thrustMode: null,
    lvrClb: false,
    phase: "PREFLIGHT",
    holdTrackDeg: 0,
    srsTargetKt: 0,
    liftoffT: null,
    prevCasKt: null,
    casRateKtS: 0,
    headwindKt: null,
    apprMemo: null,
  };
}

// What the laws and the mode logic read from the aircraft.
type Derived = {
  casKt: number;
  machNow: number;
  altFt: number;
  heightFt: number; // above the airfield (thrust reduction, acceleration)
  raFt: number; // radio height (AP engagement, RWY TRK, the 700 ft memo)
  vsFpm: number;
  headingDeg: number;
  speeds: CharacteristicSpeeds;
  ils?: IlsGeometry;
  towerHeadwindKt: number; // PERF APPR wind along the runway
};

function derive(p: AircraftProfile, s: AircraftState, ctx: AutoflightContext): Derived {
  const alt = -s.z;
  return {
    casKt: ctx.adrCasKt ?? tasToCas(s.vTAS, alt) * MS_TO_KT,
    machNow: s.vTAS / isa(alt).a,
    altFt: alt * M_TO_FT,
    heightFt: (alt - ctx.env.groundElevM) * M_TO_FT,
    raFt: radioHeightOr(p, s, ctx.env.groundElevM),
    vsFpm: s.vTAS * Math.sin(s.gamma) * MS_TO_FPM,
    headingDeg: ((s.psi * R2D) % 360 + 360) % 360,
    speeds: characteristicSpeeds(p, s, ctx.perf.v2Kt),
    ils: ctx.ils ? ilsGeometry(s, ctx.ils, ilsAntennaUpM(p, s)) : undefined,
    towerHeadwindKt: towerHeadwindKt(ctx),
  };
}

// The headwind of the PERF APPR wind along the landing runway (the tuned
// ILS's); none without a runway.
function towerHeadwindKt(ctx: AutoflightContext): number {
  const w = ctx.perf.approachWind;
  if (!w || !ctx.ils) return 0;
  return windComponents(w.fromDeg, w.speedKt, ctx.ils.runwayCourseRad * R2D).headKt;
}

// VAPP and the tower's headwind the FMGC works with: as memorised at
// 700 ft, or the PERF APPR entries.
const apprEntries = (af: AutoflightState, d: Derived, perf: PerfData) =>
  af.apprMemo ?? { vappKt: perf.vappKt, towerHeadwindKt: d.towerHeadwindKt };

const casForMach = (s: AircraftState, mach: number) =>
  tasToCas(mach * isa(-s.z).a, -s.z) * MS_TO_KT;

const apEngaged = (af: AutoflightState) => af.ap1 || af.ap2;
const fdOn = (af: AutoflightState) => af.fd1 || af.fd2;
const round = (v: number, step: number) => Math.round(v / step) * step;

const CLIMBING: VerticalMode[] = ["SRS", "CLB", "OP CLB"];

type SpeedTarget = { kt: number; mach: boolean }; // CAS; mach: set as a Mach number
type Target = SpeedTarget & { managed: boolean };

// CAS or Mach, whichever is lower: below the crossover altitude the CAS.
function casOrMach(s: AircraftState, kt: number, mach: number): SpeedTarget {
  const machKt = casForMach(s, mach);
  return machKt < kt ? { kt: machKt, mach: true } : { kt, mach: false };
}

// Managed speed by flight phase; in approach the manoeuvring speed of the
// flaps lever position, and in the landing configuration the ground speed
// mini's VAPP TARGET (FCOM PRO-SUP-10 p.802; the FCOM's speed profile ends
// "VAPP/GS MIN").
function managedSpeed(af: AutoflightState, s: AircraftState, d: Derived, perf: PerfData): SpeedTarget {
  const sp = d.speeds;
  const kt = (v: number): SpeedTarget => ({ kt: v, mach: false });
  switch (af.phase) {
    case "PREFLIGHT":
    case "TAKEOFF":
      return kt(perf.v2Kt + 10);
    case "CLIMB":
      return d.altFt < perf.speedLimitAltFt
        ? kt(perf.speedLimitKt)
        : casOrMach(s, perf.climbKt, perf.climbMach);
    case "CRUISE":
      return { kt: casForMach(s, perf.cruiseMach), mach: true };
    case "DESCENT":
      return d.altFt < perf.speedLimitAltFt
        ? kt(perf.speedLimitKt)
        : casOrMach(s, perf.descentKt, perf.descentMach);
    case "APPROACH": {
      const lever = s.flapsLever;
      if (lever === 0) return kt(sp.greenDotKt);
      if (lever === 1) return kt(sp.sKt ?? sp.greenDotKt);
      if (lever < 4) return kt(sp.fKt ?? sp.greenDotKt);
      const e = apprEntries(af, d, perf);
      return kt(vappTargetKt(e.vappKt, e.towerHeadwindKt, af.headwindKt ?? 0, sp.vfeKt));
    }
    case "GO AROUND":
      return kt(sp.greenDotKt);
  }
}

// The speed target as the PFD shows it: SRS's (in a go-around at most
// VLS + 25 kt), or the managed or the selected one.
function shownTarget(af: AutoflightState, s: AircraftState, d: Derived, perf: PerfData): Target {
  if (af.vertical === "SRS") {
    const ga = af.phase === "GO AROUND";
    const kt = ga ? Math.min(af.srsTargetKt, d.speeds.vlsKt + SRS_GA_MAX_ABOVE_VLS_KT) : af.srsTargetKt;
    return { kt, mach: false, managed: true };
  }
  if (af.fcu.speedManaged) return { ...managedSpeed(af, s, d, perf), managed: true };
  if (af.fcu.machMode) return { kt: casForMach(s, af.fcu.mach), mach: true, managed: false };
  return { kt: af.fcu.speedKt, mach: false, managed: false };
}

// The speed the FG and the A/THR fly: the target, kept between VLS and
// VMAX (a selected speed may be below VLS; the guidance stops at VLS).
export function speedTarget(
  af: AutoflightState,
  s: AircraftState,
  d: Derived,
  perf: PerfData
): SpeedTarget {
  const t = shownTarget(af, s, d, perf);
  return { kt: Math.min(Math.max(t.kt, d.speeds.vlsKt), d.speeds.vmaxKt), mach: t.mach };
}

// ALT is armed whenever the active mode moves toward the FCU altitude.
export function altArmed(af: AutoflightState, altFt: number): boolean {
  const v = af.vertical;
  const above = af.fcu.altitudeFt > altFt;
  if (v === null || v === "ALT*" || v === "ALT" || v === "G/S*" || v === "G/S") return false;
  if (CLIMBING.includes(v)) return above;
  if (v === "OP DES") return !above;
  const rising = v === "V/S" ? af.fcu.vsFpm > 0 : af.fcu.fpaDeg > 0;
  const sinking = v === "V/S" ? af.fcu.vsFpm < 0 : af.fcu.fpaDeg < 0;
  return (rising && above) || (sinking && !above);
}

// Approach phase (MCDU PERF APPR: ACTIVATE APPR) until the FMS exists.
export function activateApproach(af: AutoflightState): AutoflightState {
  return { ...af, phase: "APPROACH" };
}

export function applyCommand(
  p: AircraftProfile,
  af0: AutoflightState,
  s: AircraftState,
  cmd: Command,
  ctx: AutoflightContext
): AutoflightState {
  const af: AutoflightState = { ...af0, fcu: { ...af0.fcu } };
  const d = derive(p, s, ctx);
  const fcu = af.fcu;
  // LAND, FLARE and ROLL OUT can be left only by GO AROUND (p.681): the
  // FCU's mode selections are not taken, its windows still change.
  const landing = inLandingMode(af);
  if ("fcu" in cmd) {
    if (landing && cmd.action !== "set") return af;
    const { fcu: knob, action, value } = cmd;
    switch (knob) {
      case "SPD":
        if (action === "set" && value !== undefined) {
          if (fcu.machMode) fcu.mach = value;
          else fcu.speedKt = value;
        } else if (action === "pull") {
          if (value !== undefined) fcu.speedKt = value;
          else if (fcu.speedManaged) fcu.speedKt = Math.round(speedTarget(af, s, d, ctx.perf).kt);
          fcu.speedManaged = false;
        } else if (action === "push") fcu.speedManaged = true;
        break;
      case "HDG":
        if (action === "set" && value !== undefined) fcu.headingDeg = value;
        else if (action === "pull") {
          fcu.headingDeg = value ?? fcu.headingDeg;
          af.lateral = fcu.trkFpa ? "TRK" : "HDG";
        }
        // push (NAV) needs the flight plan: FMS
        break;
      case "ALT":
        if (action === "set" && value !== undefined) {
          fcu.altitudeFt = value;
          // A new altitude during the capture: V/S at the current rate, a
          // mode reversion with its triple click (FCOM DSC-31-10).
          if (af.vertical === "ALT*") {
            af.vertical = "V/S";
            fcu.vsFpm = round(d.vsFpm, 100);
            af.clickN = (af.clickN ?? 0) + 1;
          }
        } else if (action === "pull") {
          if (value !== undefined) fcu.altitudeFt = value;
          if (fcu.altitudeFt > d.altFt + 50) af.vertical = "OP CLB";
          else if (fcu.altitudeFt < d.altFt - 50) af.vertical = "OP DES";
        }
        // Pushed: CLB and DES are managed modes that need NAV, which the
        // FMS gives (CLB is not available in HDG/TRK, FCOM
        // PRO-NOR-SRP-01-30 p.632): nothing engages.
        break;
      case "VS":
      case "FPA": {
        const fpa = knob === "FPA";
        if (action === "set" && value !== undefined) {
          if (fpa) fcu.fpaDeg = value;
          else fcu.vsFpm = value;
        } else if (action === "pull" || action === "push") {
          if (fpa) fcu.fpaDeg = action === "push" ? 0 : value ?? Math.round(s.gamma * R2D * 10) / 10;
          else fcu.vsFpm = action === "push" ? 0 : value ?? round(d.vsFpm, 100);
          af.vertical = fpa ? "FPA" : "V/S";
        }
        break;
      }
    }
    return af;
  }
  if ("press" in cmd) {
    switch (cmd.press) {
      case AF_CONTROLS.AP1:
      case AF_CONTROLS.AP2: {
        const key = cmd.press === AF_CONTROLS.AP1 ? "ap1" : "ap2";
        const other = key === "ap1" ? "ap2" : "ap1";
        if (af[key]) af[key] = false;
        else if (apAllowed(af, s, d)) {
          af[key] = true;
          // Both APs only for an approach (APPR armed or engaged); the
          // second one otherwise takes over from the first (general A320
          // knowledge).
          if (af[other] && !approachMode(af)) af[other] = false;
          // Without FD modes the autopilot engages in the basic modes.
          if (af.vertical === null) {
            af.vertical = fcu.trkFpa ? "FPA" : "V/S";
            fcu.vsFpm = round(d.vsFpm, 100);
            fcu.fpaDeg = Math.round(s.gamma * R2D * 10) / 10;
          }
          if (af.lateral === null) {
            af.lateral = fcu.trkFpa ? "TRK" : "HDG";
            fcu.headingDeg = Math.round(d.headingDeg);
          }
        }
        break;
      }
      case AF_CONTROLS.AP_DISC:
        af.ap1 = false;
        af.ap2 = false;
        break;
      case AF_CONTROLS.ATHR:
        af.athr = af.athr === "OFF" ? "ARMED" : "OFF";
        if (af.athr === "OFF") af.athrDisc = true;
        break;
      case AF_CONTROLS.ATHR_DISC:
        af.athr = "OFF";
        af.athrDisc = true;
        break;
      case AF_CONTROLS.LOC:
        if (landing) break;
        af.locArmed = !af.locArmed;
        if (!af.locArmed) af.gsArmed = false;
        break;
      case AF_CONTROLS.APPR: {
        if (landing) break;
        const arm = !(af.locArmed && af.gsArmed);
        af.locArmed = arm && af.lateral !== "LOC" && af.lateral !== "LOC*";
        af.gsArmed = arm && af.vertical !== "G/S" && af.vertical !== "G/S*";
        break;
      }
      case AF_CONTROLS.FD1:
      case AF_CONTROLS.FD2: {
        const wasGuiding = apEngaged(af) || fdOn(af);
        if (cmd.press === AF_CONTROLS.FD1) af.fd1 = !af.fd1;
        else af.fd2 = !af.fd2;
        // An FD switched on with no AP or FD engaged engages the basic
        // modes, at the current vertical speed (or path) and heading (or
        // track).
        if (!wasGuiding && fdOn(af)) {
          if (af.vertical === null) {
            af.vertical = fcu.trkFpa ? "FPA" : "V/S";
            fcu.vsFpm = round(d.vsFpm, 100);
            fcu.fpaDeg = Math.round(s.gamma * R2D * 10) / 10;
          }
          if (af.lateral === null) {
            af.lateral = fcu.trkFpa ? "TRK" : "HDG";
            fcu.headingDeg = Math.round(d.headingDeg);
          }
        }
        break;
      }
      case AF_CONTROLS.SPD_MACH:
        if (fcu.machMode) fcu.speedKt = Math.round(casForMach(s, fcu.mach));
        else fcu.mach = Math.round(d.machNow * 100) / 100;
        fcu.machMode = !fcu.machMode;
        break;
      case AF_CONTROLS.TRK_FPA:
        if (landing) break;
        fcu.trkFpa = !fcu.trkFpa;
        if (af.lateral === "HDG" || af.lateral === "TRK") af.lateral = fcu.trkFpa ? "TRK" : "HDG";
        if (af.vertical === "V/S" || af.vertical === "FPA") {
          af.vertical = fcu.trkFpa ? "FPA" : "V/S";
          fcu.fpaDeg = Math.round(s.gamma * R2D * 10) / 10;
          fcu.vsFpm = round(d.vsFpm, 100);
        }
        break;
    }
  }
  return af;
}

function apAllowed(af: AutoflightState, s: AircraftState, d: Derived): boolean {
  if (s.onGround || s.alphaProt || d.raFt < AP_MIN_HEIGHT_FT) return false;
  return af.liftoffT === null || af.t - af.liftoffT >= AP_AFTER_LIFTOFF_S;
}

export function autoflightStep(
  p: AircraftProfile,
  af0: AutoflightState,
  s: AircraftState,
  crew: CrewControls,
  ctx: AutoflightContext,
  dt: number
): AutoflightOutput {
  const af: AutoflightState = { ...af0, fcu: { ...af0.fcu } };
  const { perf } = ctx;
  const d = derive(p, s, ctx);
  af.t += dt;
  const athrDisc = af.athrDisc === true;
  delete af.athrDisc;
  // Speed trend: the CAS rate, smoothed over SPEED_TREND_TAU_S as the
  // PFD's trend arrow (the first step estimates it from the TAS rate). Raw,
  // a gust's step in airspeed made the SRS and speed laws, and so the
  // flight director's pitch bar, jump from one frame to the next.
  if (af.prevCasKt === null) {
    af.casRateKtS = s.vDot * MS_TO_KT * (d.casKt / Math.max(s.vTAS * MS_TO_KT, 1));
  } else {
    const raw = (d.casKt - af.prevCasKt) / dt;
    af.casRateKtS += (raw - af.casRateKtS) * (1 - Math.exp(-dt / SPEED_TREND_TAU_S));
  }
  af.prevCasKt = d.casKt;
  // The headwind the ADIRS measures, along the heading (ground speed mini).
  const headwindKt = -(s.windN * Math.cos(s.psi) + s.windE * Math.sin(s.psi)) * MS_TO_KT;
  af.headwindKt =
    af.headwindKt === null
      ? headwindKt
      : af.headwindKt + (headwindKt - af.headwindKt) * (1 - Math.exp(-dt / GS_MINI_WIND_TAU_S));
  // Below 700 ft in the approach phase, VAPP and the wind are memorised.
  if (af.phase === "APPROACH" && d.raFt < APPR_MEMO_FT) {
    if (af.apprMemo === null) af.apprMemo = { vappKt: perf.vappKt, towerHeadwindKt: d.towerHeadwindKt };
  } else af.apprMemo = null;
  const lever = crew.lever;
  const toga = lever >= 1 - DETENT;
  const flxMct = Math.abs(lever - p.leverMct) < DETENT;

  // --- Take-off: levers to FLX/MCT or TOGA on the ground ---
  if (s.onGround && af.phase === "PREFLIGHT" && (toga || flxMct)) {
    af.phase = "TAKEOFF";
    af.athr = "ARMED";
    af.srsTargetKt = perf.v2Kt + 10;
    if (fdOn(af)) {
      af.vertical = "SRS";
      af.lateral = "RWY";
    }
  }
  if (af.phase === "TAKEOFF" && !s.onGround && af.liftoffT === null) af.liftoffT = af.t;
  if (af.lateral === "RWY" && !s.onGround && d.raFt >= 30) {
    af.lateral = "RWY TRK";
    af.holdTrackDeg = d.headingDeg;
  }

  // --- Go-around: TOGA in flight with the slats or flaps out. The FDs come
  // on with their bars (HDG-V/S: the FPV gives way to them) ---
  if (!s.onGround && toga && s.confPos > 0 && af.phase !== "TAKEOFF" && af.phase !== "GO AROUND") {
    af.phase = "GO AROUND";
    af.fd1 = true;
    af.fd2 = true;
    af.fcu.trkFpa = false;
    af.vertical = "SRS";
    af.lateral = "GA TRK";
    af.holdTrackDeg = d.headingDeg;
    af.locArmed = false;
    af.gsArmed = false;
    af.athr = "ARMED";
    // A selected speed reverts to managed: the one automatic selected to
    // managed change (FCOM DSC-22_30).
    af.fcu.speedManaged = true;
    // The speed at engagement or VAPP, whichever is higher (shownTarget
    // keeps it within VLS + 25 kt).
    af.srsTargetKt = Math.max(d.casKt, apprEntries(af, d, perf).vappKt);
  }

  // --- Autopilot disconnection (on the runway too, but in an autoland's
  // FLARE and ROLL OUT; and in ROLL OUT 20° off the runway's heading) ---
  const autoland = af.vertical === "FLARE" || af.vertical === "ROLL OUT";
  const offRunway =
    af.vertical === "ROLL OUT" && d.ils !== undefined && Math.abs(wrap180(d.headingDeg - d.ils.courseDeg)) >= ROLLOUT_MAX_OFF_DEG;
  if (
    apEngaged(af) &&
    (Math.abs(crew.stickX) > STICK_OVERRIDE ||
      Math.abs(crew.stickY) > STICK_OVERRIDE ||
      s.alphaProt ||
      (s.onGround && !autoland) ||
      offRunway)
  ) {
    af.ap1 = false;
    af.ap2 = false;
  }
  // Without AP or FD there is no guidance mode.
  if (!apEngaged(af) && !fdOn(af)) {
    af.vertical = null;
    af.lateral = null;
    af.locArmed = false;
    af.gsArmed = false;
  }

  // --- Phases and SRS's end at the acceleration altitude: OP CLB, as
  // CLB needs NAV, which the FMS gives (FCOM PRO-NOR-SRP-01-30 p.632: in
  // HDG/TRK, OP CLB engages at the acceleration altitude). In the go-around
  // the target is then green dot (FCTM NO-180 p.213) ---
  if (af.phase === "TAKEOFF" && !s.onGround && d.heightFt >= perf.accAglFt) {
    af.phase = "CLIMB";
    if (af.vertical === "SRS") af.vertical = "OP CLB";
  }
  if (af.phase === "GO AROUND" && d.heightFt >= perf.gaAccAglFt && af.vertical === "SRS") {
    af.vertical = "OP CLB";
  }
  af.phase = nextPhase(af, d, perf);

  // --- Altitude capture and hold ---
  const altErr = d.altFt - af.fcu.altitudeFt;
  if (altArmed(af, d.altFt) && Math.abs(altErr) <= captureBandFt(d.vsFpm) + 5) af.vertical = "ALT*";
  if (af.vertical === "ALT*" && Math.abs(altErr) < 20) af.vertical = "ALT";

  // --- Localizer and glideslope ---
  const g = d.ils;
  if (g && ctx.ils) {
    const toCourse = wrap180(d.headingDeg - g.courseDeg);
    if (af.locArmed && g.alongM > 0 && Math.abs(g.locDeg) < 2.5) {
      // Capture once the LOC law asks for no more than the present intercept.
      const asked = wrap180(locTrackDeg(g) - g.courseDeg);
      const closing = Math.sign(g.crossM) === Math.sign(toCourse) || Math.abs(g.crossM) < 30;
      if (closing && Math.abs(asked) <= Math.abs(toCourse) + 1) {
        af.lateral = "LOC*";
        af.locArmed = false;
      }
    }
    if (af.lateral === "LOC*" && Math.abs(g.crossM) * K_LOC < 1 && Math.abs(toCourse) < 3) af.lateral = "LOC";
    const locOn = af.lateral === "LOC*" || af.lateral === "LOC";
    if (af.gsArmed && locOn && g.alongM > 0 && Math.abs(g.gsDeg) < 0.7) {
      const gammaGs = gammaForGlideslope(s, g, ctx.ils.glidePathDeg);
      const below = g.heightErrM > 0;
      if ((below && gammaGs <= s.gamma) || (!below && gammaGs >= s.gamma) || Math.abs(g.gsDeg) < GS_ON_BEAM_DEG) {
        af.vertical = "G/S*";
        af.gsArmed = false;
      }
    }
    if (af.vertical === "G/S*" && Math.abs(g.gsDeg) < 0.1) af.vertical = "G/S";
  }
  // --- The landing modes ---
  if (af.vertical === "G/S" && af.lateral === "LOC" && !s.onGround && d.raFt <= LAND_RA_FT && (apEngaged(af) || fdOn(af))) {
    af.vertical = "LAND";
    af.lateral = "LAND";
  }
  if (af.vertical === "LAND" && !s.onGround) {
    const sinkFps = Math.max(0, -d.vsFpm / 60);
    const { raFt, tauS } = p.flare?.autoland ?? AUTOLAND;
    const flareFt = Math.min(raFt[1], Math.max(raFt[0], sinkFps * tauS));
    if (d.raFt <= flareFt) {
      af.vertical = "FLARE";
      af.lateral = "FLARE";
    }
  }
  if ((af.vertical === "LAND" || af.vertical === "FLARE") && s.onGround) {
    af.vertical = "ROLL OUT";
    af.lateral = "ROLL OUT";
  }

  // --- Autothrust ---
  const shown = shownTarget(af, s, d, perf);
  const target = speedTarget(af, s, d, perf);
  const athrOff = athrLogic(p, af, s, d, lever, perf, target.mach, athrDisc);

  // --- The landing capability (FMA's fourth column) ---
  const cap = capabilityStep(af0, af, d.raFt);
  af.capability = cap.capability;
  if (cap.click) af.clickN = (af.clickN ?? 0) + 1;

  // --- Guidance ---
  const gammaT = verticalLaw(p, af, s, d, target.kt, ctx);
  const bankLaw = lateralLaw(af, s, d);
  // Decrabbed in FLARE, the bank into the wind that holds the path.
  const bankT = bankLaw !== null && af.lateral === "FLARE" && p.rudder ? bankLaw + sideslipBank(p.rudder, s) : bankLaw;
  const out: AutoflightOutput = { af, speed: { kt: shown.kt, managed: shown.managed }, ...(athrOff ? { athrOff } : {}) };
  if (apEngaged(af) && gammaT !== null && bankT !== null) {
    const v = af.vertical;
    const maxG = v === "SRS" ? MAX_G_SRS : v === "CLB" || v === "OP CLB" || v === "OP DES" ? MAX_G_SPEED : MAX_G;
    out.ap = { nz: nzForPath(s, gammaT, maxG), rollRate: rollRateForBank(s, bankT) };
  }
  if (fdOn(af) && gammaT !== null) {
    out.fd = { pitchDeg: (gammaT + s.alpha) * R2D, bankDeg: (bankT ?? 0) * R2D, fpaDeg: gammaT * R2D };
  }
  if (af.vertical === "ROLL OUT" && d.ils && (apEngaged(af) || fdOn(af))) {
    const toCourse = wrap180(d.ils.courseDeg - d.headingDeg);
    out.rollout = { steer: Math.max(-1, Math.min(1, ROLLOUT_K_CROSS * d.ils.crossM + ROLLOUT_K_HDG * toCourse)) };
  }
  // The align phase (7 Dec 2026, with the rudder): in FLARE the autopilot
  // yaws the nose onto the runway's course with the rudder, the sideslip
  // that decrabs it, while the roll keeps the centreline.
  if (af.lateral === "FLARE" && apEngaged(af) && d.ils && p.rudder) {
    const betaDeg = wrap180(d.ils.courseDeg - s.psi * R2D);
    out.rudder = Math.max(-1, Math.min(1, betaDeg / p.rudder.maxSideslipDeg));
  }
  if (af.athr === "ACTIVE" && s.thrustLock === "NONE") {
    out.athr =
      af.thrustMode === "THR CLB"
        ? 1
        : af.thrustMode === "THR IDLE" || af.thrustMode === "IDLE"
          ? 0
          : athrForSpeed(p, s, d.casKt, target.kt);
  }
  return out;
}

function nextPhase(af: AutoflightState, d: Derived, perf: PerfData): FlightPhase {
  switch (af.phase) {
    case "CLIMB":
      return af.vertical === "ALT" && af.fcu.altitudeFt >= perf.cruiseAltFt ? "CRUISE" : "CLIMB";
    case "CRUISE":
      return af.fcu.altitudeFt < d.altFt - 1000 && af.vertical !== "ALT" ? "DESCENT" : "CRUISE";
    default:
      return af.phase;
  }
}

function athrLogic(
  p: AircraftProfile,
  af: AutoflightState,
  s: AircraftState,
  d: Derived,
  lever: number,
  perf: PerfData,
  machTarget: boolean,
  athrDisc: boolean
): boolean {
  // TOGA LK ends only when the A/THR is disconnected, by a pushbutton or
  // the levers to IDLE (general knowledge: "to cancel ALPHA FLOOR or TOGA
  // LK, disconnect the A/THR"; the flight model's togaLkClearByAthrOff):
  // the thrust is then the levers'.
  if (s.thrustLock === "TOGA LK" && p.togaLkClearByAthrOff && (athrDisc || lever <= p.idleLeverMax)) {
    af.athr = "OFF";
    af.thrustMode = null;
    af.lvrClb = false;
    return true;
  }
  if (s.thrustLock !== "NONE") {
    // α-floor engages the A/THR in A.FLOOR, then TOGA LK.
    af.athr = "ACTIVE";
    af.thrustMode = s.thrustLock;
    af.lvrClb = false;
    return false;
  }
  if (af.athr !== "OFF") {
    if (lever <= p.idleLeverMax) af.athr = "OFF";
    else af.athr = lever <= p.leverCl + DETENT ? "ACTIVE" : "ARMED";
  }
  if (af.athr === "OFF") af.thrustMode = null;
  else if (af.athr === "ARMED") {
    af.thrustMode =
      lever >= 1 - DETENT
        ? "MAN TOGA"
        : Math.abs(lever - p.leverMct) < DETENT
          ? s.flexFrac > 0
            ? "MAN FLX"
            : "MAN MCT"
          : "MAN THR";
  } else {
    const v = af.vertical;
    af.thrustMode =
      v !== null && CLIMBING.includes(v)
        ? "THR CLB"
        : v === "OP DES"
          ? "THR IDLE"
          : v === "FLARE" && d.raFt <= IDLE_RA_FT
            ? "IDLE"
            : machTarget
            ? "MACH"
            : "SPEED";
  }
  const thrRed = af.phase === "GO AROUND" ? perf.gaThrRedAglFt : perf.thrRedAglFt;
  af.lvrClb =
    af.athr === "ARMED" &&
    !s.onGround &&
    (af.phase === "TAKEOFF" || af.phase === "CLIMB" || af.phase === "GO AROUND") &&
    d.heightFt >= thrRed;
  return false;
}

function verticalLaw(
  p: AircraftProfile,
  af: AutoflightState,
  s: AircraftState,
  d: Derived,
  targetKt: number,
  ctx: AutoflightContext
): number | null {
  const altErr = d.altFt - af.fcu.altitudeFt;
  switch (af.vertical) {
    case null:
      return null;
    case "SRS": {
      // V2 + 10 (or the go-around speed), at no more than 18° of pitch and
      // at least 120 fpm.
      const gamma = gammaForSpeed(s, d.casKt, af.casRateKtS, targetKt);
      const maxGamma = 18 * (Math.PI / 180) - s.alpha;
      return Math.max(Math.min(gamma, maxGamma), gammaForVs(s, 120));
    }
    case "CLB":
    case "OP CLB":
      return Math.max(gammaForSpeed(s, d.casKt, af.casRateKtS, targetKt), 0);
    case "OP DES":
      return Math.min(gammaForSpeed(s, d.casKt, af.casRateKtS, targetKt), 0);
    case "ALT*":
      return gammaForVs(s, captureVsFpm(altErr));
    case "ALT":
      return gammaForVs(s, altHoldVsFpm(altErr));
    case "V/S":
      return gammaForVs(s, af.fcu.vsFpm);
    case "FPA":
      return af.fcu.fpaDeg * (Math.PI / 180);
    case "G/S*":
    case "G/S":
    case "LAND":
      return d.ils && ctx.ils ? gammaForGlideslope(s, d.ils, ctx.ils.glidePathDeg) : s.gamma;
    case "FLARE": {
      // The sink rate eased in proportion to the height.
      const { tauS, sinkFps } = p.flare?.autoland ?? AUTOLAND;
      return gammaForVs(s, -(d.raFt / tauS + sinkFps) * 60);
    }
    case "ROLL OUT":
      return null;
  }
}

function lateralLaw(af: AutoflightState, s: AircraftState, d: Derived): number | null {
  switch (af.lateral) {
    case null:
      return null;
    case "RWY":
      return 0;
    case "RWY TRK":
    case "GA TRK":
      return bankForTrack(s, af.holdTrackDeg);
    case "HDG":
    case "TRK":
      return bankForTrack(s, af.fcu.headingDeg);
    case "LOC*":
    case "LOC":
    case "LAND":
      return d.ils ? bankForLoc(s, d.ils) : 0;
    case "FLARE":
      // Wings level over the centreline's last feet, the rudder decrabbing
      // (the align phase: out.rudder).
      return d.ils ? bankForLoc(s, d.ils) * 0.5 : 0;
    case "ROLL OUT":
      return null;
  }
}
