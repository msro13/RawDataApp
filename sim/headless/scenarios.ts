// Scenarios the headless runner knows. The A320 EGKK → EGSS session joins
// this list once its content exists; until then the flight game's ILS start
// exercises the pipeline.
import { ilsAntennaUpM, radioHeightOr } from "../aircraft/gear";
import { initialState, trimState } from "../aircraft/integrator";
import { driftAngle, flightPathAngle, groundSpeed, groundTrack, sideslipBank, verticalSpeed } from "../aircraft/kinematics";
import type { AircraftProfile, ConfId } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import { characteristicSpeeds } from "../aircraft/speeds";
import { A350_GAME } from "../aircraft/profiles/a350-game";
import { A350_900 } from "../aircraft/profiles/a350-900";
import type { AircraftState } from "../aircraft/state";
import {
  AF_CONTROLS,
  activateApproach,
  applyCommand,
  autoflightStep,
  initialAutoflight,
  type AutoflightContext,
  type AutoflightOutput,
} from "../autoflight/autoflight";
import type { Command } from "../content/schema";
import { vappTargetKt } from "../autoflight/laws";
import type { AutoflightState, PerfData } from "../autoflight/types";
import { D2R, FT_TO_M, M_TO_FT, MS_TO_FPM, MS_TO_KT, NM_TO_M, PHYS, R2D } from "../units";
import { casToTas, tasToCas } from "../world/atmosphere";
import { computeILSAndBird, defaultILS, groundElevAt, runwayFrame } from "../world/ils";
import { GAME_ILS, GAME_MINIMA } from "../world/runways";
import { meanWind, windComponents, windVector, type WindSetting } from "../world/wind";
import type { Scenario } from "./runner";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wrapPi = (x: number) => ((((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

// Where the flight game starts, chosen on its setup screen.
export type GameStart = {
  distNm: number; // where the aircraft starts, from the threshold (interceptGeometry)
  angleDeg: number; // intercept angle; 0 = established on the localizer
  side: "L" | "R"; // side of the final approach course it comes from, seen inbound
  wind?: WindSetting; // the tower's wind; still air if absent
};

// VAPP's wind correction: a third of the tower's headwind (FCTM NO-110
// p.167), at least 5 kt and at most 15 kt (FCOM PRO-SUP-10 p.801).
export function apprCorKt(headwindKt: number): number {
  return clamp(headwindKt / 3, 5, 15);
}

// Joining at an angle, the aircraft flies this far along its track to the
// intercept point (about a minute), or this share of its distance out
// when that is less, so that a short final still joins on the approach.
export const INTERCEPT_LEAD_NM = 3;
export const INTERCEPT_LEAD_SHARE = 0.4;

// Joining at an angle, the aircraft meets the localizer first and the
// glideslope this long after, flying level under it (decided 18 Nov 2026,
// the user: it started at the glideslope's height where it joined, so the
// two came together as it turned onto final).
export const GS_AFTER_LOC_S = 10;

// Where a start is, NM: it starts distNm from the threshold (as the DME
// reads; decided 18 Nov 2026, the user: chosen 5 NM, it started at 7.7 NM,
// as the distance was where it joined the localizer); joining at an angle,
// leadNm along its track takes it onto the localizer joinNm out, offNm to
// the side of it and alongNm out along it at the start.
export function interceptGeometry(start: Pick<GameStart, "distNm" | "angleDeg">) {
  const theta = start.angleDeg * D2R;
  const leadNm = start.angleDeg > 0 ? Math.min(INTERCEPT_LEAD_NM, INTERCEPT_LEAD_SHARE * start.distNm) : 0;
  const offNm = leadNm * Math.sin(theta);
  const alongNm = Math.sqrt(start.distNm * start.distNm - offNm * offNm);
  return { leadNm, offNm, alongNm, joinNm: alongNm - leadNm * Math.cos(theta) };
}

// Configuration by distance on a decelerated approach (FCOM PRO-NOR-SOP-18-B
// p.536-538): clean far out, FLAPS 1 at green dot, FLAPS 2 by 2,000 ft,
// the gear down once the flaps are at 2, FLAPS 3 and FULL once it is down,
// landing configuration inside 4 NM.
function configFor(distNm: number): { conf: ConfId; gearDown: boolean } {
  if (distNm >= 11) return { conf: "0", gearDown: false };
  if (distNm >= 8) return { conf: "1", gearDown: false };
  if (distNm >= 6) return { conf: "2", gearDown: true };
  if (distNm >= 4) return { conf: "3", gearDown: true };
  return { conf: "FULL", gearDown: true };
}

// Target speed for a configuration at the game's weight, as managed speed
// has it: S in CONF 1, F in CONF 2 and 3, and in CONF FULL the ground speed
// mini's VAPP TARGET: VAPP (VLS + the wind correction for the tower's
// headwind) plus the headwind at the aircraft above the tower's (headKt;
// by default the tower's, which gives VAPP).
function targetSpeedKt(conf: ConfId, gearDown: boolean, altFt: number, towerHeadKt: number, headKt = towerHeadKt): number {
  const p = A320CEO_CFM56;
  if (conf === "0") return p.initCasKt;
  const probe = trimState(p, { altFt, casKt: 160, mass: p.initMass, conf, gearDown }).state;
  const v = characteristicSpeeds(p, probe);
  if (conf === "1") return Math.round(v.sKt ?? 180);
  if (conf === "FULL") return Math.round(vappTargetKt(vappForHeadwindKt(towerHeadKt), towerHeadKt, headKt, v.vfeKt));
  return Math.round(v.fKt ?? 160);
}

// The heading and the path through the air that fly a track and a path
// over the ground in a wind (m/s north and east): into the wind by the wind
// correction angle, and, in a headwind, a shallower path through the air
// for the same glideslope, as the ground speed is lower.
function flyInWind(tasMs: number, trackRad: number, groundGammaRad: number, wn: number, we: number) {
  const along = wn * Math.cos(trackRad) + we * Math.sin(trackRad); // tailwind
  const across = -wn * Math.sin(trackRad) + we * Math.cos(trackRad); // blowing to the right
  let airGamma = groundGammaRad;
  let wca = 0;
  let gs = tasMs;
  for (let k = 0; k < 5; k++) {
    const h = tasMs * Math.cos(airGamma);
    wca = Math.asin(clamp(-across / h, -1, 1));
    gs = h * Math.cos(wca) + along;
    airGamma = Math.asin(clamp((gs * Math.tan(groundGammaRad)) / tasMs, -1, 1));
  }
  return { headingRad: trackRad + wca, airGammaRad: airGamma };
}

export type GameStartPlan = {
  state: AircraftState;
  headingDeg: number; // flown, into the wind
  trackDeg: number; // over the ground
  driftDeg: number; // track - heading
  altFt: number;
  casKt: number; // the managed target (in CONF FULL the ground speed mini's)
  vappKt: number; // VLS CONF FULL + the wind correction
  groundSpeedKt: number;
  conf: ConfId;
  gearDown: boolean;
  onGlideslope: boolean; // established on the localizer and glideslope
  joinNm: number; // where it joins the localizer, from the threshold (distNm straight in)
  leadNm: number; // along its track to there
  captureNm: number; // where its level flight meets the glideslope, from the threshold (distNm on it)
  // The mean wind at the start (the ND's), and the tower wind's components
  // on the runway (positive: headwind, from the right).
  windFromDeg: number;
  windKt: number;
  headwindKt: number;
  crosswindKt: number;
};

// The aircraft for a start: on the extended centreline at the chosen
// distance, or at that distance on a track that joins at the chosen angle
// closer in (interceptGeometry). Straight in, its height is 3,000 ft or the
// glideslope's where it starts, whichever is lower: established on the
// glideslope it descends on it, otherwise it flies level to the intercept.
// Joining at an angle it flies level at 3,000 ft or the glideslope's height
// GS_AFTER_LOC_S inside the point where it joins the localizer, at its
// speed along the course (the managed speed for its configuration, less the
// tower's headwind), whichever is lower. In a wind it starts as a pilot
// would have it: heading into the wind so the track is the planned one, on
// the glideslope over the ground, at the managed speed (in CONF FULL VAPP
// with the wind correction, plus the ground speed mini's increment for the
// stronger wind aloft).
export function gameStartPlan(start: GameStart): GameStartPlan {
  const p = A320CEO_CFM56;
  const ils = GAME_ILS;
  const course = ils.runwayCourseRad;
  // From the right of the course (seen inbound) the aircraft turns left
  // onto it, so it tracks to the left of the course; and the other way round.
  const track = course + (start.side === "R" ? -1 : 1) * start.angleDeg * D2R;
  const { leadNm, joinNm } = interceptGeometry(start);
  const lead = leadNm * NM_TO_M;
  const ix = ils.thresholdX_m - Math.cos(course) * joinNm * NM_TO_M;
  const iy = ils.thresholdY_m - Math.sin(course) * joinNm * NM_TO_M;
  const slope = Math.tan(ils.glidePathDeg * D2R);
  const glideslopeFt = (nm: number) => (nm * NM_TO_M * slope + ils.tch_m + ils.thresholdElevation_m) * M_TO_FT;
  const { conf, gearDown } = configFor(start.distNm);
  const wind = start.wind && start.wind.speedKt > 0 ? start.wind : undefined;
  const tower = wind ? windComponents(wind.fromDeg, wind.speedKt, course * R2D) : { headKt: 0, crossKt: 0 };
  let meetNm = joinNm;
  if (start.angleDeg > 0) {
    const joinFt = Math.min(p.initAltFt, glideslopeFt(joinNm));
    const tasMs = casToTas(targetSpeedKt(conf, gearDown, joinFt, tower.headKt) / MS_TO_KT, joinFt * FT_TO_M);
    meetNm = joinNm - ((tasMs * MS_TO_KT - tower.headKt) * GS_AFTER_LOC_S) / 3600;
  }
  const gsFt = glideslopeFt(meetNm);
  const altFt = Math.round(Math.min(p.initAltFt, gsFt));
  const onGlideslope = gsFt < p.initAltFt && start.angleDeg === 0;
  // Where the glideslope meets the game's 3,000 ft.
  const levelNm = (p.initAltFt * FT_TO_M - ils.tch_m - ils.thresholdElevation_m) / slope / NM_TO_M;
  const mean = wind ? meanWind(wind, altFt - ils.thresholdElevation_m * M_TO_FT) : { fromDeg: 0, speedKt: 0 };
  const headKt = windComponents(mean.fromDeg, mean.speedKt, track * R2D).headKt;
  const casKt = targetSpeedKt(conf, gearDown, altFt, tower.headKt, headKt);
  const groundGammaDeg = onGlideslope ? -ils.glidePathDeg : 0;
  const w = windVector(mean.fromDeg, mean.speedKt);
  const flown = wind
    ? flyInWind(casToTas(casKt / MS_TO_KT, altFt * FT_TO_M), track, groundGammaDeg * D2R, w.n, w.e)
    : undefined;
  const heading = flown ? flown.headingRad : track;
  const trimmed = trimState(p, {
    altFt,
    casKt,
    mass: p.initMass,
    gammaDeg: flown ? flown.airGammaRad * R2D : groundGammaDeg,
    headingDeg: heading * R2D,
    conf,
    gearDown,
  }).state;
  // On the glideslope, its antenna is on the beam (the CG under it).
  const state: AircraftState = {
    ...trimmed,
    ...(onGlideslope ? { z: trimmed.z + ilsAntennaUpM(p, trimmed) } : {}),
    x: ix - Math.cos(track) * lead,
    y: iy - Math.sin(track) * lead,
    // Ground spoilers armed with the gear down (SOP p.538); autobrake set
    // in the approach preparation.
    spoilersArmed: gearDown,
    autobrake: "LO",
    autobrakeSel: "LO",
    ...(flown ? { windN: w.n, windE: w.e, gammaRef: groundGammaDeg * D2R } : {}),
  };
  const deg360 = (rad: number) => ((Math.round(rad * R2D) % 360) + 360) % 360;
  return {
    state,
    headingDeg: deg360(heading),
    trackDeg: deg360(track),
    driftDeg: (track - heading) * R2D,
    altFt,
    casKt,
    vappKt: gameVappKt(wind),
    groundSpeedKt: groundSpeed(state) * MS_TO_KT,
    conf,
    gearDown,
    onGlideslope,
    joinNm,
    leadNm,
    captureNm: Math.min(meetNm, levelNm),
    windFromDeg: mean.fromDeg,
    windKt: mean.speedKt,
    headwindKt: tower.headKt,
    crosswindKt: tower.crossKt,
  };
}

// The flight game's start with no choice made: straight in, 12 NM out.
export const DEFAULT_GAME_START: GameStart = { distNm: 12, angleDeg: 0, side: "R" };

// The flight game's start. With no choice made: the A320 level at 3,000 ft
// on the localizer, 12 NM out, clean with the gear up and autobrake LO (as
// after the approach checklist); the ground spoilers are armed with the
// gear.
export function flightGameStart(start?: GameStart): AircraftState {
  return gameStartPlan(start ?? DEFAULT_GAME_START).state;
}

// VLS in CONF FULL with the gear down at the game's weight, CAS (the same
// at any approach height).
let vlsFullKt: number | undefined;
function gameVlsFullKt(): number {
  if (vlsFullKt === undefined) {
    const p = A320CEO_CFM56;
    const probe = trimState(p, { altFt: 1000, casKt: 160, mass: p.initMass, conf: "FULL", gearDown: true }).state;
    vlsFullKt = characteristicSpeeds(p, probe).vlsKt;
  }
  return vlsFullKt;
}

// VAPP for the game's weight and the tower's headwind: VLS in CONF FULL
// plus the wind correction, as the FMGC rounds it.
const vappForHeadwindKt = (towerHeadKt: number) => Math.round(gameVlsFullKt() + apprCorKt(towerHeadKt));

// VAPP for the game's weight and the tower's wind.
export function gameVappKt(wind?: WindSetting): number {
  return vappForHeadwindKt(wind ? windComponents(wind.fromDeg, wind.speedKt, GAME_ILS.runwayCourseRad * R2D).headKt : 0);
}

// The flight game's autoflight: a raw-data approach flown by hand (FCTM
// NO-120): AP, FDs and A/THR off, the FPV on (TRK-FPA) with the runway track
// selected on the FCU, and the go-around altitude set. Thrust levers to TOGA
// with the flaps out start the go-around: the FDs come on in SRS / GA TRK
// and the A/THR arms (MAN TOGA). At the go-around acceleration altitude
// (GAME_GA_ACC_FT above the runway) SRS gives way to OP CLB and the target
// to green dot (FCOM PRO-NOR-SOP-20 p.569, FCTM NO-180 p.213; decided 1 Dec
// 2026, the user, in place of SRS up to the go-around altitude of 26 Oct).
export const GAME_GA_ALT_FT = 3000;
// The PERF GO AROUND page's ACC: 1,500 ft above the runway (general
// knowledge, the FMS's default; the FCOM's example page shows 1500/2000).
export const GAME_GA_ACC_FT = 1500;
export function gameAutoflight(start?: GameStart): { af: AutoflightState; ctx: AutoflightContext } {
  const vappKt = gameVappKt(start?.wind);
  const wind = start?.wind;
  const perf: PerfData = {
    v2Kt: vappKt + 10,
    vappKt,
    thrRedAglFt: 1500,
    accAglFt: 1500,
    gaThrRedAglFt: 1500,
    gaAccAglFt: GAME_GA_ACC_FT,
    speedLimitKt: 250,
    speedLimitAltFt: 10_000,
    climbKt: 250,
    climbMach: 0.78,
    cruiseAltFt: 30_000,
    cruiseMach: 0.78,
    descentKt: 250,
    descentMach: 0.78,
    // PERF APPR: the tower's wind without the gusts, for the ground speed mini.
    approachWind: wind && wind.speedKt > 0 ? { fromDeg: wind.fromDeg, speedKt: wind.speedKt } : undefined,
    // And the CAT I DA in the BARO field.
    minimum: GAME_MINIMA,
  };
  const af = activateApproach(
    initialAutoflight({
      trkFpa: true,
      headingDeg: Math.round(GAME_ILS.runwayCourseRad * R2D),
      altitudeFt: GAME_GA_ALT_FT,
    })
  );
  return {
    af: { ...af, fd1: false, fd2: false },
    ctx: { perf, env: { groundElevM: GAME_ILS.thresholdElevation_m }, ils: GAME_ILS },
  };
}

// A drill that starts coupled on the ILS (the TCAS drill; decided 18 Nov
// 2026, the user): the game's autoflight with AP1 and both FDs on in LOC
// and G/S, the FD bars (HDG-V/S), the A/THR active in SPEED with the
// levers in the CL detent, as a crew has it on a coupled ILS. The start
// must be established on the localizer and the glideslope (straight in,
// below 3,000 ft).
export function gameCoupledAutoflight(start: GameStart): { af: AutoflightState; ctx: AutoflightContext } {
  const { af, ctx } = gameAutoflight(start);
  return {
    af: {
      ...af,
      fcu: { ...af.fcu, trkFpa: false },
      ap1: true,
      fd1: true,
      fd2: true,
      athr: "ACTIVE",
      thrustMode: "SPEED",
      vertical: "G/S",
      lateral: "LOC",
      locArmed: false,
      gsArmed: false,
    },
    ctx,
  };
}
// Its aircraft: the levers in CL.
export function gameCoupledStart(start: GameStart): AircraftState {
  return { ...gameStartPlan(start).state, thrustCmd: A320CEO_CFM56.leverCl };
}

// The game's EFIS FD pushbuttons (decided 20 Nov 2026, the user, with the
// FCU: as in the aircraft): they switch the flight directors and nothing
// more. Each EFIS panel's switches its own side's (1 Dec 2026, the user:
// FD1 and FD2 separate, as on the aircraft; until then one pushbutton
// switched both); without a side, both, as two presses. Switched on with
// no AP or FD engaged, the FDs come on in the basic modes, HDG-V/S or
// TRK-FPA as the FCU has it (applyCommand); APPR, LOC and HDG-V/S are the
// pilot's, on the FCU.
export function efisFdCommands(af: AutoflightState, side?: 1 | 2): Command[] {
  if (side === 1) return [{ press: AF_CONTROLS.FD1 }];
  if (side === 2) return [{ press: AF_CONTROLS.FD2 }];
  const on = !(af.fd1 || af.fd2);
  return [
    ...(af.fd1 !== on ? [{ press: AF_CONTROLS.FD1 } as Command] : []),
    ...(af.fd2 !== on ? [{ press: AF_CONTROLS.FD2 } as Command] : []),
  ];
}


const a350IlsHandsOff: Scenario = (() => {
  let centred = false;
  let landed = false;
  return {
    id: "a350-ils-hands-off",
    title: "A350 game start: level on the localizer, hands off",
    profile: A350_900,
    initial: () => {
      centred = false;
      landed = false;
      return initialState(A350_900);
    },
    pilot: (_t, s) => ({ stickX: 0, stickY: 0, thrust: s.thrustCmd }),
    durationS: 180,
    observe: (_t, s, emit) => {
      if (!centred) {
        const ils = computeILSAndBird(s, defaultILS, defaultILS.runwayCourseRad * R2D);
        if (ils.gsValid && ils.gsNorm <= 0) {
          centred = true;
          emit("glideslope-centred", { dmeNm: Math.round(ils.ilsDmeNm * 100) / 100 });
        }
      }
      if (!landed && (s.onGround || s.crashed)) {
        landed = true;
        emit(s.crashed ? "crash" : "touchdown");
      }
    },
  };
})();

// The game's start flown as a pilot would: decelerate and configure on the
// flaps schedule, gear down at the glideslope, CONF FULL at VAPP on the
// path, flare, retard at 20 ft, MAX REV to 70 kt and REV IDLE to 20 kt,
// with autobrake LO. The path and the flare are flown through the
// autopilot inputs; thrust, flaps, gear and speedbrakes as the crew. In a
// wind it also tracks the localizer (in still air the start is lined up
// and stays so), and VAPP carries the wind correction.
function gameApproach(o: { id: string; title: string; wind?: WindSetting; seed?: number }): Scenario {
  const P = A320CEO_CFM56;
  const ILS = GAME_ILS;
  const THR_FT = ILS.thresholdElevation_m * M_TO_FT;
  const wind = o.wind;
  const headwindKt = wind ? windComponents(wind.fromDeg, wind.speedKt, ILS.runwayCourseRad * R2D).headKt : 0;
  const VAPP = 131 + apprCorKt(headwindKt); // VLS CONF FULL at 64 t + the correction
  // Lever position → target speed (flaps lever 0, 1, 2, 3, FULL).
  const TARGET_KT = [210, 190, 170, 155, VAPP];
  let lastCrabDeg = 0;
  let lever = 0;
  let flaps = 0;
  let gear = false;
  let onPath = false;
  let prevCas = 0;
  // observe() state
  let lastFlaps = 0;
  let gearLocked = false;
  let pathEvent = false;
  let gate = false;
  let landed = false;
  let lastVsFpm = 0;
  let tdAlong = 0;
  let reversed = false;
  let decel = false;
  let stopped = false;
  const heightFt = (s: AircraftState) => -s.z * M_TO_FT - THR_FT; // the CG's, over the threshold
  const raFt = (s: AircraftState) => radioHeightOr(P, s, groundElevAt(ILS, s.x, s.y));
  const casOf = (s: AircraftState) => tasToCas(s.vTAS, -s.z) * MS_TO_KT;
  const pathFt = (s: AircraftState) =>
    (Math.tan(ILS.glidePathDeg * D2R) * Math.max(runwayFrame(s, ILS).along_m, 0) +
      ILS.tch_m) *
    M_TO_FT;
  // Roll rate that tracks the localizer: the course, turned toward the
  // centreline by 1° for each 10 m off (at most 10°), banking up to 20°
  // (5° below 100 ft) to fly that track over the ground.
  const tracking = (s: AircraftState) => {
    const offM = runwayFrame(s, ILS).cross_m; // positive: the runway is to the right
    const trackCmd = ILS.runwayCourseRad + clamp(offM * 0.0017, -0.17, 0.17);
    const maxBank = (raFt(s) < 100 ? 5 : 20) * D2R;
    // Decrabbed in the flare, a little bank into the wind on top.
    const bankCmd = clamp(3 * wrapPi(trackCmd - groundTrack(s)), -maxBank, maxBank) + (P.rudder ? sideslipBank(P.rudder, s) : 0);
    return clamp(1.5 * (bankCmd - s.phi), -0.15, 0.15);
  };
  return {
    id: o.id,
    title: o.title,
    profile: P,
    wind,
    seed: o.seed,
    ground: ILS.ground,
    initial: () => {
      const s = wind ? gameStartPlan({ distNm: 12, angleDeg: 0, side: "R", wind }).state : flightGameStart();
      lastCrabDeg = 0;
      lever = s.thrustCmd;
      flaps = 0;
      gear = false;
      onPath = false;
      prevCas = casOf(s);
      lastFlaps = 0;
      gearLocked = false;
      pathEvent = false;
      gate = false;
      landed = false;
      lastVsFpm = 0;
      reversed = false;
      decel = false;
      stopped = false;
      return s;
    },
    pilot: (_t, s) => {
      const dt = 1 / 60;
      const cas = casOf(s);
      const casRate = (cas - prevCas) / dt;
      prevCas = cas;
      if (s.onGround) {
        const thrust = cas > 70 ? -1 : cas > 20 ? -0.02 : 0;
        return { stickX: 0, stickY: 0, thrust, flapsLever: flaps, gearDown: true, speedbrakeLever: 0 };
      }
      const h = heightFt(s) + ilsAntennaUpM(P, s) * M_TO_FT; // the glide path is the ILS antenna's
      const ra = raFt(s); // the flare and the retard on the radio altimeter
      const path = pathFt(s);
      if (!onPath && h >= path) onPath = true;
      // Flaps one position at a time on the schedule (each below its VFE),
      // gear down at the glideslope, FULL once it is down and locked.
      if (onPath) gear = true;
      if (s.confPos === s.confTarget) {
        if (flaps === 0 && cas < 225) flaps = 1;
        else if (flaps === 1 && cas < 195) flaps = 2;
        else if (flaps === 2 && gear && cas < 180) flaps = 3;
        else if (flaps === 3 && s.gearPos >= 1 && cas < 172) flaps = 4;
      }
      const target = TARGET_KT[flaps];
      // Speed on thrust, speedbrakes when well fast above 1,000 ft; retard
      // at 20 ft.
      lever = clamp(lever + dt * (0.02 * (target - cas) - 0.08 * casRate), 0, P.leverCl);
      const speedbrakeLever = cas > target + 12 && h > 1_000 ? 1 : 0;
      // Hold 3,000 ft, then the glide path; flare from 30 ft RA (FCOM
      // PRO-NOR-SOP-19 p.565: about 30 ft). In a gusty
      // wind a firmer flare, with no prolonged hold-off: a gust dying away
      // at idle would leave the aircraft floating towards α-max (FCTM
      // NO-170 p.209-210).
      let gammaCmd = onPath
        ? -ILS.glidePathDeg * D2R + clamp((path - h) * 0.0004, -0.035, 0.035)
        : clamp((P.initAltFt - THR_FT - h) * 0.0003, -0.05, 0.05);
      if (ra < 30) gammaCmd = (wind ? -1.2 : -0.8) * D2R;
      const nz = Math.cos(s.gamma) + (s.vTAS / PHYS.g) * 0.6 * (gammaCmd - flightPathAngle(s));
      // In the flare the crew decrabs with the rudder, the nose onto the
      // runway's course (FCTM NO-170 p.202).
      const rs = P.rudder;
      const rudder = wind && rs && ra < 30 ? clamp(wrapPi(ILS.runwayCourseRad - s.psi) / (rs.maxSideslipDeg * D2R), -1, 1) : 0;
      return {
        stickX: 0,
        stickY: 0,
        rudder,
        thrust: ra < 20 ? 0 : lever,
        flapsLever: flaps,
        gearDown: gear,
        // Ground spoilers armed with the gear down (SOP p.538).
        spoilersArmed: gear,
        speedbrakeLever,
        ap: { nz, rollRate: wind ? tracking(s) : -0.5 * s.phi },
      };
    },
    durationS: 400,
    observe: (_t, s, emit) => {
      const cas = Math.round(casOf(s));
      if (s.flapsLever !== lastFlaps) {
        lastFlaps = s.flapsLever;
        emit("flaps", { lever: s.flapsLever, casKt: cas });
      }
      if (!gearLocked && s.gearPos >= 1 && !s.onGround) {
        gearLocked = true;
        emit("gear-down", { casKt: cas });
      }
      if (!pathEvent && onPath) {
        pathEvent = true;
        const ils = computeILSAndBird(s, ILS, ILS.runwayCourseRad * R2D);
        emit("glideslope", { dmeNm: Math.round(ils.ilsDmeNm * 10) / 10 });
      }
      if (!gate && !s.onGround && raFt(s) < 1_000) {
        gate = true;
        emit("1000ft", {
          casKt: cas,
          confPos: s.confPos,
          gearPos: s.gearPos,
          lever: Math.round(s.thrustCmd * 1000) / 1000,
          n1Pct: Math.round(s.n1 * 1000) / 10,
        });
      }
      if (!landed && (s.onGround || s.crashed)) {
        landed = true;
        tdAlong = runwayFrame(s, ILS).along_m;
        emit(s.crashed ? "crash" : "touchdown", {
          casKt: cas,
          sinkFpm: Math.round(s.gear ? s.gear.sinkFpm : -lastVsFpm),
          fromThresholdM: Math.round(-runwayFrame(s, ILS).along_m),
          ...(wind
            ? {
                // From the centreline, positive right of it; the crab the
                // aircraft touched down with.
                offCentrelineM: Math.round(-runwayFrame(s, ILS).cross_m * 10) / 10,
                crabDeg: Math.round(lastCrabDeg * 10) / 10,
              }
            : {}),
        });
      }
      if (!s.onGround) {
        lastVsFpm = verticalSpeed(s) * MS_TO_FPM;
        lastCrabDeg = -driftAngle(s) * R2D;
      }
      if (!reversed && s.reverser >= 1) {
        reversed = true;
        emit("reverse-deployed", { casKt: cas });
      }
      if (!decel && s.autobrakeActive) {
        decel = true;
        emit("autobrake-decel", { casKt: cas });
      }
      if (landed && !stopped && s.onGround && groundSpeed(s) < 0.1) {
        stopped = true;
        emit("stopped", { rollM: Math.round(tdAlong - runwayFrame(s, ILS).along_m) });
      }
    },
  };
}

const a320GameApproach = gameApproach({
  id: "a320-game-approach",
  title: "A320 game start flown to a stop: flaps, gear, glideslope, reverse, autobrake LO",
});

// The same in a gusty crosswind from the right with light turbulence: the
// localizer has to be tracked with the wind correction angle, the gusts
// and the gradient near the ground move the speed. From 40° right of the
// course (130 on runway 09, about 040 on 36).
const a320GameCrosswind = gameApproach({
  id: "a320-game-crosswind",
  title: "A320 game start flown to a stop in a gusty crosswind (40° right, 15G25) with light turbulence",
  wind: { fromDeg: GAME_ILS.runwayCourseRad * R2D + 40, speedKt: 15, gustKt: 25, turbulence: "LIGHT" },
  seed: 7,
});

// An autoland (decided 1 Dec 2026, the user: the FCOM's LAND, FLARE and
// ROLL OUT): the game's coupled start 4 NM out, AP1 and AP2 with APPR and
// the A/THR in SPEED, CONF FULL and the gear down; the crew retards the
// levers at RETARD (10 ft), selects MAX REV on the ground to 70 kt and
// REV IDLE to 20 kt, with autobrake LO; the AP flies the flare and steers
// the rollout. The events give each mode's radio height and the touchdown.
function gameAutoland(o: { id: string; title: string; wind?: WindSetting; seed?: number; profile?: AircraftProfile }): Scenario {
  const P = o.profile ?? A320CEO_CFM56;
  const ILS = GAME_ILS;
  const start: GameStart = { distNm: 4, angleDeg: 0, side: "R", ...(o.wind ? { wind: o.wind } : {}) };
  let out: AutoflightOutput;
  let modes = "";
  let thrustMode: string | null = null;
  let landed = false;
  let stopped = false;
  let retarded = false;
  const raFt = (s: AircraftState) => radioHeightOr(P, s, groundElevAt(ILS, s.x, s.y));
  const casOf = (s: AircraftState) => tasToCas(s.vTAS, -s.z) * MS_TO_KT;
  const { ctx } = gameCoupledAutoflight(start);
  return {
    id: o.id,
    title: o.title,
    profile: P,
    ...(o.wind ? { wind: o.wind } : {}),
    ...(o.seed !== undefined ? { seed: o.seed } : {}),
    ground: ILS.ground,
    initial: () => {
      const s = gameCoupledStart(start);
      let af = gameCoupledAutoflight(start).af;
      af = applyCommand(P, { ...af, vertical: "G/S", lateral: "LOC" }, s, { press: AF_CONTROLS.AP2 }, ctx);
      out = { af };
      modes = "";
      thrustMode = null;
      landed = false;
      stopped = false;
      retarded = false;
      return { ...s, flapsLever: 4 };
    },
    pilot: (_t, s) => {
      const ra = raFt(s);
      // RETARD at 10 ft (the A/THR at IDLE from 30 ft); then reverse.
      if (!retarded && (ra < 10 || s.onGround)) retarded = true;
      const cas = casOf(s);
      const thrust = !retarded ? P.leverCl : s.onGround ? (cas > 70 ? -1 : cas > 20 ? -0.02 : 0) : 0;
      out = autoflightStep(P, out.af, s, { lever: thrust, stickX: 0, stickY: 0 }, { ...ctx, env: { groundElevM: groundElevAt(ILS, s.x, s.y) } }, 1 / 60);
      const apOn = out.af.ap1 || out.af.ap2;
      return {
        stickX: out.rollout && apOn ? out.rollout.steer : 0,
        stickY: 0,
        thrust,
        flapsLever: 4,
        gearDown: true,
        spoilersArmed: true,
        ap: out.ap,
        // FLARE's align phase: the AP decrabs with the rudder.
        rudder: apOn ? out.rudder : undefined,
        athr: out.athr,
        athrOff: out.athrOff,
      };
    },
    durationS: 150,
    observe: (_t, s, emit) => {
      const ra = Math.round(raFt(s) * 10) / 10;
      const now = `${out.af.vertical}/${out.af.lateral}`;
      if (now !== modes) {
        modes = now;
        emit("modes", { vertical: out.af.vertical ?? "", lateral: out.af.lateral ?? "", raFt: ra, ap: out.af.ap1 || out.af.ap2 });
      }
      if (out.af.thrustMode !== thrustMode) {
        thrustMode = out.af.thrustMode;
        emit("thrust", { mode: thrustMode ?? "", raFt: ra });
      }
      if (!landed && s.onGround) {
        landed = true;
        const f = runwayFrame(s, ILS);
        emit("touchdown", {
          sinkFpm: Math.round(s.gear ? s.gear.sinkFpm : 0),
          distM: Math.round(-f.along_m),
          centreM: Math.round(-f.cross_m * 10) / 10,
          casKt: Math.round(casOf(s)),
        });
      }
      if (landed && !stopped && s.onGround && groundSpeed(s) < 0.1) {
        stopped = true;
        const f = runwayFrame(s, ILS);
        emit("stopped", { distM: Math.round(-f.along_m), centreM: Math.round(-f.cross_m * 10) / 10, ap: out.af.ap1 || out.af.ap2 });
      }
    },
  };
}

const a320GameAutoland = gameAutoland({
  id: "a320-game-autoland",
  title: "A320 autoland from the game's coupled start: AP1+2, LAND, FLARE, IDLE, RETARD, ROLL OUT to a stop",
});

// The same in a crosswind within the autoland limits (20 kt; LIM-22-20).
const a320GameAutolandCrosswind = gameAutoland({
  id: "a320-game-autoland-crosswind",
  title: "A320 autoland in a 15 kt crosswind from 60° right with light turbulence",
  wind: { fromDeg: GAME_ILS.runwayCourseRad * R2D + 60, speedKt: 15, turbulence: "LIGHT" },
  seed: 3,
});

// Both in the game's A350, whose flare begins 15 ft higher.
const a350GameAutoland = gameAutoland({
  id: "a350-game-autoland",
  title: "The game's A350: the same autoland",
  profile: A350_GAME,
});
const a350GameAutolandCrosswind = gameAutoland({
  id: "a350-game-autoland-crosswind",
  title: "The game's A350: the same autoland in a crosswind",
  profile: A350_GAME,
  wind: { fromDeg: GAME_ILS.runwayCourseRad * R2D + 60, speedKt: 15, turbulence: "LIGHT" },
  seed: 3,
});

export const SCENARIOS: Record<string, Scenario> = {
  [a350IlsHandsOff.id]: a350IlsHandsOff,
  [a320GameApproach.id]: a320GameApproach,
  [a320GameCrosswind.id]: a320GameCrosswind,
  [a320GameAutoland.id]: a320GameAutoland,
  [a320GameAutolandCrosswind.id]: a320GameAutolandCrosswind,
  [a350GameAutoland.id]: a350GameAutoland,
  [a350GameAutolandCrosswind.id]: a350GameAutolandCrosswind,
};
