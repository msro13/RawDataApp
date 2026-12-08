// A failure as it runs: the air it adds to the wind, its warnings, the
// callout chips, the memory items checked step by step (check.ts) and the
// figures the debrief scores (assess.ts). Pure; the game and the headless
// tests step it the same way (sim/game/tick.ts).
import { radioHeightOr } from "../aircraft/gear";
import { DETENT } from "../aircraft/engines";
import { groundSpeed, groundTrack, verticalSpeed } from "../aircraft/kinematics";
import type { AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import type { FailurePhrase } from "../aircraft/aural";
import type { AutoflightState } from "../autoflight/types";
import { MS_TO_FPM, MS_TO_KT, PHYS, R2D, M_TO_FT } from "../units";
import { tasToCas } from "../world/atmosphere";
import { microburstAir, microburstAhead } from "../world/microburst";
import type { RunwayILS } from "../world/ils";
import { groundElevAt, runwayFrame } from "../world/ils";
import { GAME_ILS, MALE_36_LDA_M } from "../world/runways";
import type { RaSectors, TrafficPlot } from "../world/traffic";
import { STILL_AIR, type AirMotion } from "../world/wind";
import { DRILLS, PRECAUTION_GATE_FT, rng, type PrecautionGate } from "./catalog";
import { itemsAtOnset, itemsStep, type ItemState, type Vars } from "./check";
import type { CalloutId, FailureId, FailurePlan, WsAhead } from "./types";
import { TCAS_RUN_INIT, tcasRunStep, type TcasRun } from "./tcas";
import { cautionOn, gpwsNow, GS_HARD_EVERY_S, GS_SOFT_EVERY_S, type GpwsNow } from "./gpws";
import { conflictS, highestAheadM, safeAhead, TERRAIN_INIT, terrainStep, type TerrainAlert, type TerrainState } from "./terrain";
import { brakeRunInit, brakeRunStep, type BrakeControls, type BrakeRun, type BrakeStepOut } from "./brakes";
import { DETECT_INIT, detectStep, F_CLEAR, type WindshearDetect } from "./windshear";
import { stallAlpha, stallWarning } from "./stall";
import { characteristicSpeeds } from "../aircraft/speeds";

// The chips stay this long after the alert, or until one is tapped
// (estimate). One call (decided 19 Nov 2026, the user: the chips went only
// with the right one, and a wrong tap left them up): the first tap is the
// call, right or wrong, and the debrief says which.
export const CHIPS_S = 8;
// SRS ORDERS FOLLOW is judged over this long from TOGA.
export const SRS_WINDOW_S = 20;
// Out of the windshear: the F-factor below F_CLEAR and the flag off for
// this long.
const OUT_QUIET_S = 3;
// After a touchdown, the debrief comes as the landing report's would.
const AFTER_TOUCHDOWN_S = 8;
// At the latest, this long after the alert; after a caution, which comes
// further out, long enough for the landing (about 2 min from its 1,500 ft).
const MAX_RUN_S = 120;
const CAUTION_MAX_S = 300;
// Full back stick (the windshear's "if necessary the sidestick may be
// pulled fully back").
const FULL_BACK = 0.9;
// Following SRS without FD bars: towards 17.5° of pitch (QRH p.112 note).
export const NO_FD_PITCH_DEG = 17.5;

export type FailureRun = {
  plan: FailurePlan;
  t: number;
  detect: WindshearDetect;
  onsetT: number | null; // when the memory items' alert came
  onsetBy: FailureId | null; // which drill's items the alert calls for
  onsetRaFt: number;
  onsetConfig: { flapsLever: number; gearDown: boolean } | null;
  items: Record<string, ItemState>;
  events: string[]; // the right callout, once tapped: "callout:<id>"
  chips: CalloutId[]; // their order on the screen
  called: CalloutId | null; // the chip tapped: the call made, right or wrong
  apWas: boolean;
  apDroppedByPilot: boolean;
  togaT: number | null; // since the alert
  srsErrSum: number; // |pitch − FD pitch| summed over SRS_WINDOW_S
  srsN: number;
  minRaFt: number;
  alphaProtS: number;
  shearEntered: boolean; // the reactive WINDSHEAR came on
  maxF: number;
  quietS: number;
  outT: number | null; // out of the windshear, since the alert
  tdT: number | null; // a touchdown after the alert, since it
  vsFpm: number;
  crashed: boolean; // a crash, or a touchdown short of the runway
  shortOfRunway: boolean;
  done: boolean;
  // W/S AHEAD: the amber caution before any warning, and the QRH's
  // precautions as they stood at the gate (the red warning, or 500 ft RA).
  amberT: number | null;
  amberRaFt: number;
  gate: PrecautionGate | null;
  gateRaFt: number;
  // A run that stayed a caution: a go-around flown instead (delay the
  // landing), and the touchdown's sink rate.
  cautionTogaT: number | null; // since the caution
  tdSinkFpm: number | null;
  // The red warning's go-around: the first flap retraction and the gear
  // up, since the alert, and whether in the shear or climbing then.
  flapsStep: { t: number; steps: number; inShear: boolean } | null;
  gearUp: { t: number; climbing: boolean; inShear: boolean } | null;
  // The TCAS drill: its intruder, TA and RA, and what was done (tcas.ts).
  tcas: TcasRun | null;
  // LOSS OF BRAKING: the brakes, what was done, the stop (brakes.ts).
  brk: BrakeRun | null;
  // EGPWS: the terrain look-ahead and the escape (terrain.ts).
  egpws: EgpwsRun | null;
  // A GPWS caution on final (gpws.ts; absent in the runs before 8 Dec
  // 2026's).
  gpws?: GpwsRun | null;
  // STALL RECOVERY: the warning, the stall and the recovery (stall.ts).
  stall: StallRun | null;
};

export type StallRun = {
  warning: boolean; // the stall warning now
  sayT: number; // its last words
  quietS: number; // the warning off this long
  outT: number | null; // out of the stall (the warning off for STALL_OUT_S), since the alert
  secondT: number | null; // the warning back after that, since the alert
  stalledS: number; // α past the stall's
  thrustT: number | null; // the levers first moved up from idle, since the alert
  thrustInStall: boolean; // that, before out of the stall
  togaInStall: boolean; // TOGA before out of the stall
  maxNzOut: number; // the greatest load factor after out of the stall
  flap1T: number | null; // FLAP 1 selected, since the alert
  onsetAltFt: number;
  minAltFt: number;
  recoveredS: number; // out of the stall, at VLS or more and climbing, this long
  prevGamma: number;
};
const STALL_RUN_INIT: StallRun = {
  warning: false,
  sayT: -Infinity,
  quietS: 0,
  outT: null,
  secondT: null,
  stalledS: 0,
  thrustT: null,
  thrustInStall: false,
  togaInStall: false,
  maxNzOut: 0,
  flap1T: null,
  onsetAltFt: 0,
  minAltFt: Infinity,
  recoveredS: 0,
  prevGamma: 0,
};

// A GPWS caution drill as it runs: the modes now, when the caution came and
// was silenced (its condition clear for 1 s), since it; PULL UP reached;
// back within a dot of the glideslope; the V/S and the glideslope's dots at
// 500 ft; the go-around's flap step and positive climb, since the alert.
export type GpwsRun = {
  now: GpwsNow | null;
  nextSayT: number; // GLIDE SLOPE's next repetition, run time
  alertT: number | null;
  quietS: number;
  silencedT: number | null;
  pullUp: boolean;
  onBeamT: number | null;
  at500: { vsFpm: number; gsDots: number | null; toga: boolean } | null;
  flapsStepT: number | null;
  flapsSteps: number;
  climbT: number | null;
};
export const GPWS_RUN_INIT: GpwsRun = {
  now: null,
  nextSayT: 0,
  alertT: null,
  quietS: 0,
  silencedT: null,
  pullUp: false,
  onBeamT: null,
  at500: null,
  flapsStepT: null,
  flapsSteps: 0,
  climbT: null,
};

export type EgpwsRun = {
  terrain: TerrainState;
  cautionT: number | null; // the first TERRAIN AHEAD, since the start
  levelT: number | null; // the descent stopped, since the first alert
  warnEndT: number | null; // the warning stopped, since the alert
  fullBackT: number | null; // full back stick first, since the alert
  heldS: number; // full back from then until the warning stopped
  spanS: number; // and the time that was
  maxBankDeg: number; // over the escape, after its first 2 s
  minClearFt: number; // the least height above the terrain ahead (the highest within the look-ahead), from the first alert
  safeS: number; // a safe path for this long
  sayT: number; // the warning's last words
};
const EGPWS_RUN_INIT: EgpwsRun = {
  terrain: TERRAIN_INIT,
  cautionT: null,
  levelT: null,
  warnEndT: null,
  fullBackT: null,
  heldS: 0,
  spanS: 0,
  maxBankDeg: 0,
  minClearFt: Infinity,
  safeS: 0,
  sayT: -Infinity,
};

export function failureInit(plan: FailurePlan): FailureRun {
  return {
    plan,
    t: 0,
    detect: DETECT_INIT,
    onsetT: null,
    onsetBy: null,
    onsetRaFt: 0,
    onsetConfig: null,
    items: {},
    events: [],
    chips: [],
    called: null,
    apWas: false,
    apDroppedByPilot: false,
    togaT: null,
    srsErrSum: 0,
    srsN: 0,
    minRaFt: Infinity,
    alphaProtS: 0,
    shearEntered: false,
    maxF: 0,
    quietS: 0,
    outT: null,
    tdT: null,
    vsFpm: 0,
    crashed: false,
    shortOfRunway: false,
    done: false,
    amberT: null,
    amberRaFt: 0,
    gate: null,
    gateRaFt: 0,
    cautionTogaT: null,
    tdSinkFpm: null,
    flapsStep: null,
    gearUp: null,
    tcas: plan.traffic ? TCAS_RUN_INIT : null,
    brk: plan.brakes ? brakeRunInit(plan.seed) : null,
    egpws: plan.hill ? EGPWS_RUN_INIT : null,
    gpws: plan.gpws ? GPWS_RUN_INIT : null,
    stall: plan.altLaw ? STALL_RUN_INIT : null,
  };
}

// The run has given its alert: the memory items' (the reactive WINDSHEAR,
// the red W/S AHEAD), or an amber caution (W/S AHEAD's precautions, the
// EGPWS's TERRAIN AHEAD).
export const failureAlerted = (run: FailureRun | null) =>
  run !== null && (run.onsetT !== null || run.amberT !== null || (run.egpws !== null && run.egpws.cautionT !== null));

// The air the failure adds at the aircraft for the next step.
export function failureAir(plan: FailurePlan, s: AircraftState, groundElevM: number): AirMotion {
  return plan.microburst ? microburstAir(plan.microburst, s.x, s.y, -s.z - groundElevM) : STILL_AIR;
}

// What the game gives the failure after a step.
export type FailureView = {
  p: AircraftProfile;
  s: AircraftState;
  af: AutoflightState;
  fdPitchDeg: number | null; // the FD's pitch order, if its bars show
  lever: number;
  stickY: number;
  taps: readonly CalloutId[]; // chips tapped since the last step
  groundElevM: number;
  shortOfRunway?: boolean; // the wheels met the ground before the threshold
  ils?: RunwayILS; // the final the TCAS drill's intruder crosses
  // LOSS OF BRAKING: the brakes' step (sim/game/tick.ts ran it before the
  // flight model) and the crew's brake controls.
  brakes?: { out: BrakeStepOut; controls: BrakeControls };
  speedbrakeLever?: number; // the crew's (EGPWS: CHECK RETRACTED)
  // The GPWS cautions: the ILS receivers' deviations in dots (null: no
  // signal), the glideslope's positive above the beam.
  gsDots?: number | null;
  locDots?: number | null;
  dt: number;
};

export type FailureOut = {
  run: FailureRun;
  windshear: boolean; // red WINDSHEAR on the PFD
  wsAhead: WsAhead | null; // W/S AHEAD on the PFD
  pwsIcon: boolean; // the windshear on the ND
  say: FailurePhrase[]; // voices to start now
  chips: CalloutId[] | null; // the callout chips on the screen
  // The TCAS drill: the intruder on the ND, and the RA's sectors on the
  // PFD's vertical speed scale.
  traffic: TrafficPlot | null;
  raSectors: RaSectors | null;
  // EGPWS: the terrain alert (the PFD's message).
  terrain?: TerrainAlert;
  // The GPWS cautions: the GPWS/G/S pushbutton's lights (GPWS red for
  // modes 1-4, G/S amber for mode 5).
  gpwsLight?: "GPWS" | "G/S" | null;
};

const shuffled = (ids: CalloutId[], seed: number): CalloutId[] => {
  const r = rng(seed ^ 0x5bd1e995);
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export function failureStep(run0: FailureRun, v: FailureView): FailureOut {
  if (run0.brk !== null) return brakingFailureStep(run0, v);
  if (run0.egpws !== null) return egpwsFailureStep(run0, v);
  if (run0.gpws) return gpwsFailureStep(run0, v);
  if (run0.stall !== null) return stallFailureStep(run0, v);
  if (run0.tcas !== null && run0.plan.traffic !== null) return tcasFailureStep(run0, v);
  const { s, af, dt } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const say: FailurePhrase[] = [];
  const mb = run.plan.microburst!;
  const raFt = radioHeightOr(v.p, s, v.groundElevM);
  const ap = af.ap1 || af.ap2;
  const det = detectStep(
    run.detect,
    {
      t: run.t,
      dt,
      airborne: !s.onGround,
      raFt,
      flapsLever: s.flapsLever,
      tasMs: s.vTAS,
      headingRad: s.psi,
      trackRad: groundTrack(s),
      x: s.x,
      y: s.y,
      windN: s.windN,
      windE: s.windE,
      windU: s.windU,
    },
    mb,
    run.plan.predictive
  );
  run.detect = det.state;
  if (det.windshearOnset) say.push("WINDSHEAR");
  if (det.pwsOnset === "RED") say.push("GO AROUND WINDSHEAR AHEAD");
  else if (det.pwsOnset === "AMBER") say.push("MONITOR RADAR DISPLAY");
  run.maxF = Math.max(run.maxF, det.state.f);
  // Short of the runway is an accident too, however gently it touched.
  run.shortOfRunway = run.shortOfRunway || v.shortOfRunway === true;
  run.crashed = run.crashed || s.crashed || run.shortOfRunway;
  run.vsFpm = verticalSpeed(s) * MS_TO_FPM;
  // The AP dropped by the pilot, not by α-prot (which disconnects it, as
  // the QRH notes).
  if (run.apWas && !ap && !s.alphaProt) run.apDroppedByPilot = true;
  run.apWas = ap;

  // The amber caution before any warning: the precautions are asked for.
  if (run.amberT === null && run.onsetT === null && !run.done && det.pws === "AMBER") {
    run.amberT = run.t;
    run.amberRaFt = raFt;
  }
  // The precautions at the gate: the red warning, or 500 ft RA (or the
  // runway) after the caution.
  const gateNow =
    run.amberT !== null &&
    run.gate === null &&
    (det.pws === "RED" || det.windshearOnset || s.onGround || raFt <= PRECAUTION_GATE_FT);
  if (gateNow) {
    run.gate = {
      flapsLever: s.flapsLever,
      athr: af.athr,
      leversInCl: Math.abs(v.lever - v.p.leverCl) < DETENT,
      fdsOn: Number(af.fd1) + Number(af.fd2),
      ap,
    };
    run.gateRaFt = raFt;
  }

  // The alert that calls for the memory items: the reactive WINDSHEAR, or a
  // red W/S AHEAD.
  if (run.onsetT === null && !run.done) {
    const by: FailureId | null = det.windshearOnset ? "WINDSHEAR" : det.pws === "RED" ? "WS_AHEAD" : null;
    if (by) {
      const drill = DRILLS[by];
      run = {
        ...run,
        onsetT: run.t,
        onsetBy: by,
        onsetRaFt: raFt,
        onsetConfig: { flapsLever: s.flapsLever, gearDown: s.gearDown },
        chips: shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
      };
      run.items = itemsAtOnset(drill.items, varsOf(run, v, ap));
    }
  }
  if (det.windshearOnset && run.onsetT !== null && !run.shearEntered) {
    run.shearEntered = true;
    run.quietS = 0;
  }

  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && run.onsetBy !== null && !run.done) {
    const since = run.t - run.onsetT;
    const drill = DRILLS[run.onsetBy];
    // The chips, until the call is made: the first tap, right or wrong
    // (a wrong one costs the callout's points, assess.ts); then they go.
    if (run.called === null && since <= CHIPS_S) {
      const call = v.taps[0];
      if (call !== undefined) {
        run.called = call;
        if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
      } else chips = run.chips;
    }
    const toga = v.lever >= 1 - DETENT;
    if (run.togaT === null && toga) run.togaT = since;
    // The go-around's configuration (W/S AHEAD): the first flap
    // retraction, and the gear up, in the shear or not, climbing or not.
    const c = run.onsetConfig;
    if (run.onsetBy === "WS_AHEAD" && c) {
      const inShear = run.shearEntered && run.outT === null;
      if (run.flapsStep === null && s.flapsLever < c.flapsLever) {
        run.flapsStep = { t: since, steps: c.flapsLever - s.flapsLever, inShear };
      }
      if (run.gearUp === null && c.gearDown && !s.gearDown) {
        run.gearUp = { t: since, climbing: !s.onGround && run.vsFpm > 0, inShear };
      }
    }
    // SRS ORDERS FOLLOW, from TOGA over SRS_WINDOW_S in the air: the pitch
    // on the FD's, or full back stick in α-prot, or without bars towards
    // 17.5°.
    if (run.togaT !== null && since - run.togaT <= SRS_WINDOW_S && !s.onGround) {
      const pitchDeg = s.theta * R2D;
      const err =
        s.alphaProt && v.stickY >= FULL_BACK
          ? 0
          : v.fdPitchDeg !== null
            ? Math.abs(pitchDeg - v.fdPitchDeg)
            : Math.max(0, NO_FD_PITCH_DEG - pitchDeg);
      run.srsErrSum += err * dt;
      run.srsN += dt;
    }
    if (!s.onGround) run.minRaFt = Math.min(run.minRaFt, raFt);
    if (s.alphaProt) run.alphaProtS += dt;
    // Out of the windshear, once in it: settled for OUT_QUIET_S.
    if (run.outT === null && run.shearEntered) {
      run.quietS = det.state.f < F_CLEAR && !det.windshear ? run.quietS + dt : 0;
      if (run.quietS >= OUT_QUIET_S) run.outT = since;
    }
    if (run.tdT === null && s.onGround) run.tdT = since;
    run.items = itemsStep(drill.items, run.items, varsOf(run, v, ap), run.events, since, run.outT === null);
    run.done = endOf(run, raFt, since);
  }
  // A caution that stayed one: a go-around flown instead (delay the
  // landing), or the landing, and the debrief at the end of it.
  if (run.onsetT === null && run.amberT !== null && !run.done) {
    const since = run.t - run.amberT;
    if (run.cautionTogaT === null && v.lever >= 1 - DETENT && !s.onGround) run.cautionTogaT = since;
    if (run.tdT === null && s.onGround) {
      run.tdT = since;
      run.tdSinkFpm = s.gear ? s.gear.sinkFpm : -run.vsFpm;
    }
    run.done = cautionEndOf(run, raFt, since);
  }
  return { run, windshear: det.windshear, wsAhead: det.pws, pwsIcon: det.pwsIcon, say, chips, traffic: null, raSectors: null };
}

// When a caution's debrief is due: after the landing, the go-around's
// climb, or a crash.
function cautionEndOf(run: FailureRun, raFt: number, since: number): boolean {
  if (run.crashed) return true;
  if (run.tdT !== null) return since - run.tdT >= AFTER_TOUCHDOWN_S;
  if (since >= CAUTION_MAX_S) return true;
  if (run.cautionTogaT !== null) {
    return since - run.cautionTogaT >= 15 && run.vsFpm > 0 && raFt >= Math.max(1500, run.amberRaFt + 300);
  }
  return false;
}

// The variables the memory items' conditions read.
function varsOf(run: FailureRun, v: FailureView, ap: boolean): Vars {
  const c = run.onsetConfig;
  return {
    toga: v.lever >= 1 - DETENT,
    lever: v.lever,
    ap,
    apDroppedByPilot: run.apDroppedByPilot,
    fd: v.af.fd1 || v.af.fd2,
    athr: v.af.athr,
    configSame: c === null || (v.s.flapsLever === c.flapsLever && v.s.gearDown === c.gearDown),
    pitchDeg: v.s.theta * R2D,
    stickY: v.stickY,
    alphaProt: v.s.alphaProt,
    speedbrakeLever: v.speedbrakeLever ?? 0,
    bankDeg: Math.abs(v.s.phi * R2D),
  };
}

// When the debrief is due.
function endOf(run: FailureRun, raFt: number, since: number): boolean {
  if (run.crashed) return true;
  if (run.tdT !== null) return since - run.tdT >= AFTER_TOUCHDOWN_S;
  if (since >= MAX_RUN_S) return true;
  const climbing = run.vsFpm > 0;
  if (run.onsetBy === "WS_AHEAD" && !run.shearEntered) {
    return since >= 15 && climbing && raFt >= Math.max(1500, run.onsetRaFt + 300);
  }
  // Out of the windshear and climbing for 10 s, or well clear above it.
  return (run.outT !== null && since - run.outT >= 10 && climbing) || (climbing && raFt >= 2000 && run.outT !== null);
}

// Where the microburst is from the aircraft (the ND's and the tests').
export const shearAhead = (run: FailureRun, s: AircraftState) =>
  microburstAhead(run.plan.microburst!, s.x, s.y, groundTrack(s));

// ---- The TCAS drill ----

// After "CLEAR OF CONFLICT", the debrief comes this long after (the
// go-around's climb under way); a TA with no RA ends this long after the
// range opens.
const AFTER_CLEAR_S = 10;
// At the latest, this long after the TA.
const TCAS_MAX_RUN_S = 150;

// The TCAS drill's step: the intruder and the TCAS (tcas.ts), the voices,
// the chips at the TA, the callout, the end of the run.
function tcasFailureStep(run0: FailureRun, v: FailureView): FailureOut {
  const { s, af, dt } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const say: FailurePhrase[] = [];
  const raFt = radioHeightOr(v.p, s, v.groundElevM);
  const ap = af.ap1 || af.ap2;
  const vs = verticalSpeed(s);
  const trk = groundTrack(s);
  const gs = groundSpeed(s);
  const o = tcasRunStep(run.tcas!, run.plan.traffic!, {
    t: run.t,
    dt,
    x: s.x,
    y: s.y,
    altM: -s.z,
    vn: Math.cos(trk) * gs,
    ve: Math.sin(trk) * gs,
    vu: vs,
    trackRad: trk,
    raFt,
    airborne: !s.onGround,
    ap,
    fds: af.fd1 || af.fd2,
    toga: v.lever >= 1 - DETENT,
    alphaProt: s.alphaProt,
    ils: v.ils ?? GAME_ILS,
  });
  run.tcas = o.run;
  if (o.taOnset) say.push("TRAFFIC TRAFFIC");
  if (o.raOnset) say.push(o.raOnset === "CLIMB" ? "CLIMB CLIMB" : "DESCEND DESCEND");
  if (o.clearOnset) say.push("CLEAR OF CONFLICT");
  run.shortOfRunway = run.shortOfRunway || v.shortOfRunway === true;
  run.crashed = run.crashed || s.crashed || run.shortOfRunway || o.run.collided;
  run.vsFpm = vs * MS_TO_FPM;
  // The alert that calls for the memory items: the TA (its callout), then
  // the RA.
  if (run.onsetT === null && !run.done && o.run.taT !== null) {
    const drill = DRILLS.TCAS_RA;
    run = {
      ...run,
      onsetT: run.t,
      onsetBy: "TCAS_RA",
      onsetRaFt: raFt,
      onsetConfig: { flapsLever: s.flapsLever, gearDown: s.gearDown },
      chips: shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
    };
    run.items = itemsAtOnset(drill.items, varsOf(run, v, ap));
  }
  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    const since = run.t - run.onsetT;
    const drill = DRILLS.TCAS_RA;
    if (run.called === null && since <= CHIPS_S) {
      const call = v.taps[0];
      if (call !== undefined) {
        run.called = call;
        if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
      } else chips = run.chips;
    }
    if (!s.onGround) run.minRaFt = Math.min(run.minRaFt, raFt);
    if (run.tdT === null && s.onGround) run.tdT = since;
    run.items = itemsStep(drill.items, run.items, varsOf(run, v, ap), run.events, since, true);
    const tc = run.tcas!;
    const opened = tc.raT === null && tc.taT !== null && !tc.tcas.ta;
    run.done =
      run.crashed ||
      (run.tdT !== null && since - run.tdT >= AFTER_TOUCHDOWN_S) ||
      (tc.clearT !== null && run.t - tc.clearT >= AFTER_CLEAR_S) ||
      (opened && since >= AFTER_CLEAR_S) ||
      since >= TCAS_MAX_RUN_S;
  }
  return {
    run,
    windshear: false,
    wsAhead: null,
    pwsIcon: false,
    say,
    chips,
    traffic: o.plot,
    raSectors: o.run.sectors,
  };
}


// ---- LOSS OF BRAKING ----

// The debrief comes this long after the stop; at the latest this long
// after the touchdown; a go-around after the touchdown ends the run once
// airborne this long.
const AFTER_STOP_S = 3;
const BRAKING_MAX_RUN_S = 120;
const AIRBORNE_AGAIN_S = 8;

// The touchdown is the alert (the brakes do nothing from it): the chips,
// the callout; the brakes' figures each step; the end at the stop, an
// excursion or a crash.
function brakingFailureStep(run0: FailureRun, v: FailureView): FailureOut {
  const { s, dt } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const raFt = radioHeightOr(v.p, s, v.groundElevM);
  const ap = v.af.ap1 || v.af.ap2;
  run.shortOfRunway = run.shortOfRunway || v.shortOfRunway === true;
  run.crashed = run.crashed || s.crashed || run.shortOfRunway;
  run.vsFpm = verticalSpeed(s) * MS_TO_FPM;
  const drill = DRILLS.LOSS_OF_BRAKING;
  if (run.onsetT === null && !run.done && s.onGround) {
    run = {
      ...run,
      onsetT: run.t,
      onsetBy: "LOSS_OF_BRAKING",
      onsetRaFt: raFt,
      onsetConfig: { flapsLever: s.flapsLever, gearDown: s.gearDown },
      chips: shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
    };
    run.items = itemsAtOnset(drill.items, varsOf(run, v, ap));
  }
  const since = run.onsetT === null ? 0 : run.t - run.onsetT;
  if (v.brakes && run.brk) {
    const ils = v.ils ?? GAME_ILS;
    const f = runwayFrame(s, ils);
    run.brk = brakeRunStep(run.brk, {
      since,
      out: v.brakes.out,
      controls: v.brakes.controls,
      lever: v.lever,
      onGround: s.onGround && run.onsetT !== null,
      distM: -f.along_m,
      crossM: f.cross_m,
      runwayEndM: MALE_36_LDA_M,
      dt,
    });
  }
  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    if (run.called === null && since <= CHIPS_S) {
      const call = v.taps[0];
      if (call !== undefined) {
        run.called = call;
        if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
      } else chips = run.chips;
    }
    if (s.onGround) run.quietS = 0;
    else run.quietS += dt;
    run.items = itemsStep(drill.items, run.items, varsOf(run, v, ap), run.events, since, true);
    const b = run.brk;
    if (b && b.excursion !== null) run.crashed = true;
    run.done =
      run.crashed ||
      (b !== null && b.stopT !== null && since - b.stopT >= AFTER_STOP_S) ||
      run.quietS >= AIRBORNE_AGAIN_S ||
      since >= BRAKING_MAX_RUN_S;
  }
  return { run, windshear: false, wsAhead: null, pwsIcon: false, say: [], chips, traffic: null, raSectors: null };
}

// ---- EGPWS ----

// The warning's words again this often while it lasts; the escape is done
// once the path has been safe this long; at the latest this long after
// the start.
const WARN_REPEAT_S = 3;
const EGPWS_SAFE_S = 3;
const EGPWS_MAX_RUN_S = 150;
// Wings level: the bank judged from this long after the alert (rolling
// out of a turn takes a moment).
const BANK_FROM_S = 2;
export const FULL_BACK_STICK = 0.9;

// The terrain look-ahead each step; the warning is the alert (the memory
// items, the chips); the caution alone, if the crew climbs on it, ends the
// run as the warning's escape does.
function egpwsFailureStep(run0: FailureRun, v: FailureView): FailureOut {
  const { s, dt } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const say: FailurePhrase[] = [];
  const ils = v.ils ?? GAME_ILS;
  const ground = (n: number, e: number) => groundElevAt(ils, n, e);
  const raFt = radioHeightOr(v.p, s, v.groundElevM);
  const ap = v.af.ap1 || v.af.ap2;
  run.shortOfRunway = run.shortOfRunway || v.shortOfRunway === true;
  run.crashed = run.crashed || s.crashed || run.shortOfRunway;
  run.vsFpm = verticalSpeed(s) * MS_TO_FPM;
  const g = { ...run.egpws! };
  const look = { x: s.x, y: s.y, altM: -s.z, trackRad: groundTrack(s), gsMs: groundSpeed(s), vsMs: verticalSpeed(s) };
  const before = g.terrain.alert;
  g.terrain = terrainStep(g.terrain, conflictS(ground, look), !s.onGround, dt);
  const alert = g.terrain.alert;
  if (alert === "CAUTION" && before === null) say.push("TERRAIN AHEAD");
  if (alert === "WARNING" && (before !== "WARNING" || run.t - g.sayT >= WARN_REPEAT_S)) {
    say.push("TERRAIN AHEAD PULL UP");
    g.sayT = run.t;
  }
  if (g.cautionT === null && alert !== null) g.cautionT = run.t;
  if (g.cautionT !== null && g.levelT === null && run.vsFpm >= 0) g.levelT = run.t - g.cautionT;
  if (g.cautionT !== null) g.minClearFt = Math.min(g.minClearFt, (look.altM - highestAheadM(ground, look)) * M_TO_FT);
  const drill = DRILLS.EGPWS;
  if (run.onsetT === null && !run.done && alert === "WARNING") {
    run = {
      ...run,
      onsetT: run.t,
      onsetBy: "EGPWS",
      onsetRaFt: raFt,
      onsetConfig: { flapsLever: s.flapsLever, gearDown: s.gearDown },
      chips: shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
    };
    run.items = itemsAtOnset(drill.items, varsOf(run, v, ap));
  }
  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    const since = run.t - run.onsetT;
    if (run.called === null && since <= CHIPS_S) {
      const call = v.taps[0];
      if (call !== undefined) {
        run.called = call;
        if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
      } else chips = run.chips;
    }
    const fullBack = v.stickY >= FULL_BACK_STICK;
    if (g.fullBackT === null && fullBack) g.fullBackT = since;
    if (g.warnEndT === null && alert !== "WARNING") g.warnEndT = since;
    if (g.fullBackT !== null && g.warnEndT === null) {
      g.spanS += dt;
      if (fullBack) g.heldS += dt;
    }
    if (s.alphaProt) run.alphaProtS += dt;
    if (g.warnEndT === null && since >= BANK_FROM_S) g.maxBankDeg = Math.max(g.maxBankDeg, Math.abs(s.phi * R2D));
    run.items = itemsStep(drill.items, run.items, varsOf(run, v, ap), run.events, since, true);
  }
  // The escape is done once the path is safe flown level, the warning
  // gone (or, on the caution alone, the caution gone).
  const safe = g.cautionT !== null && alert === null && safeAhead(ground, look);
  g.safeS = safe ? g.safeS + dt : 0;
  run.egpws = g;
  if (!run.done) {
    run.done =
      run.crashed ||
      (g.cautionT !== null && g.safeS >= EGPWS_SAFE_S && run.vsFpm > 0) ||
      run.t >= EGPWS_MAX_RUN_S;
  }
  return {
    run,
    windshear: false,
    wsAhead: null,
    pwsIcon: false,
    say,
    chips,
    traffic: null,
    raSectors: null,
    terrain: alert,
  };
}

// ---- The GPWS cautions (decided 8 Dec 2026, the user) ----

// The debrief comes this long after the go-around's positive climb.
const GPWS_AFTER_CLIMB_S = 10;

// A GPWS caution drill: the caution (SINK RATE, TOO LOW GEAR, as aural.ts
// also says them; GLIDE SLOPE said here), what was done after it, the end.
function gpwsFailureStep(run0: FailureRun, v: FailureView): FailureOut {
  const { s, af, dt } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const say: FailurePhrase[] = [];
  const raFt = radioHeightOr(v.p, s, v.groundElevM);
  const ap = af.ap1 || af.ap2;
  run.vsFpm = verticalSpeed(s) * MS_TO_FPM;
  run.shortOfRunway = run.shortOfRunway || v.shortOfRunway === true;
  run.crashed = run.crashed || s.crashed || run.shortOfRunway;
  const g = gpwsNow({
    airborne: !s.onGround,
    raFt,
    vsFpm: run.vsFpm,
    casKt: tasToCas(s.vTAS, -s.z) * MS_TO_KT,
    gearDownLocked: s.gearPos >= 1,
    gsDots: v.gsDots ?? null,
    locDots: v.locDots ?? null,
  });
  const caution = run.plan.gpws!;
  const tr: GpwsRun = { ...run.gpws!, now: g };
  const on = !run.done && cautionOn(caution, g);
  if (!run.done && g.glideSlope !== null && run.t >= tr.nextSayT) {
    say.push("GLIDE SLOPE");
    tr.nextSayT = run.t + (g.glideSlope === "HARD" ? GS_HARD_EVERY_S : GS_SOFT_EVERY_S);
  }
  const toga = v.lever >= 1 - DETENT;
  if (tr.at500 === null && !s.onGround && raFt <= 500) {
    tr.at500 = { vsFpm: run.vsFpm, gsDots: v.gsDots ?? null, toga: toga || run.togaT !== null };
  }
  if (run.onsetT === null && on) {
    tr.alertT = run.t;
    const drill = DRILLS[run.plan.id];
    run = {
      ...run,
      onsetT: run.t,
      onsetBy: run.plan.id,
      onsetRaFt: raFt,
      onsetConfig: { flapsLever: s.flapsLever, gearDown: s.gearDown },
      chips: drill.noChips ? [] : shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
    };
    run.items = itemsAtOnset(drill.items, varsOf(run, v, ap));
  }
  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    const since = run.t - run.onsetT;
    const drill = DRILLS[run.onsetBy!];
    if (!drill.noChips && run.called === null && since <= CHIPS_S) {
      const call = v.taps[0];
      if (call !== undefined) {
        run.called = call;
        if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
      } else chips = run.chips;
    }
    tr.quietS = on ? 0 : tr.quietS + dt;
    if (tr.silencedT === null && tr.quietS >= 1) tr.silencedT = Math.max(0, since - tr.quietS);
    if (g.pullUp) tr.pullUp = true;
    if (run.togaT === null && toga) run.togaT = since;
    const gs = v.gsDots;
    if (tr.onBeamT === null && (run.togaT !== null || (gs !== null && gs !== undefined && Math.abs(gs) <= 1))) tr.onBeamT = since;
    const c = run.onsetConfig;
    if (c && tr.flapsStepT === null && s.flapsLever < c.flapsLever) {
      tr.flapsStepT = since;
      tr.flapsSteps = c.flapsLever - s.flapsLever;
    }
    if (run.togaT !== null && tr.climbT === null && run.vsFpm > 200 && !s.onGround) tr.climbT = since;
    if (!s.onGround) run.minRaFt = Math.min(run.minRaFt, raFt);
    if (run.tdT === null && s.onGround) run.tdT = since;
    run.items = itemsStep(drill.items, run.items, varsOf(run, v, ap), run.events, since, true);
    run.done =
      run.crashed ||
      (run.tdT !== null && since - run.tdT >= AFTER_TOUCHDOWN_S) ||
      (tr.climbT !== null && since - tr.climbT >= GPWS_AFTER_CLIMB_S) ||
      since >= MAX_RUN_S;
  } else if (!run.done) {
    run.done = run.crashed || run.t >= MAX_RUN_S || (s.onGround && run.t > 5);
  }
  run.gpws = tr;
  return {
    run,
    windshear: false,
    wsAhead: null,
    pwsIcon: false,
    say,
    chips,
    traffic: null,
    raSectors: null,
    gpwsLight: g.pullUp || g.sinkRate || g.tooLowGear ? "GPWS" : g.glideSlope !== null ? "G/S" : null,
  };
}

// ---- STALL RECOVERY ----

// The warning's words again this often while it lasts (the cricket and
// "STALL", about 1.6 s); out of the stall once it has been quiet this long;
// recovered once at VLS or more and climbing this long; at the latest this
// long after the start. The thrust counts as increased past this much
// lever (from idle).
const STALL_REPEAT_S = 2;
export const STALL_OUT_S = 1;
const STALL_RECOVERED_S = 3;
const STALL_MAX_RUN_S = 150;
export const THRUST_UP_LEVER = 0.05;

// The stall warning each step; its first sound is the alert (the memory
// items, the chips). The debrief comes once recovered and climbing.
function stallFailureStep(run0: FailureRun, v: FailureView): FailureOut {
  const { s, dt, p } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const say: FailurePhrase[] = [];
  const ap = v.af.ap1 || v.af.ap2;
  run.crashed = run.crashed || s.crashed || s.onGround;
  run.vsFpm = verticalSpeed(s) * MS_TO_FPM;
  const st = { ...run.stall! };
  const altFt = -s.z * M_TO_FT;
  const warning = stallWarning(p, s);
  if (warning && (!st.warning || run.t - st.sayT >= STALL_REPEAT_S)) {
    say.push("STALL");
    st.sayT = run.t;
  }
  st.warning = warning;
  st.quietS = warning ? 0 : st.quietS + dt;
  const drill = DRILLS.STALL;
  if (run.onsetT === null && !run.done && warning) {
    run = {
      ...run,
      onsetT: run.t,
      onsetBy: "STALL",
      onsetRaFt: radioHeightOr(p, s, v.groundElevM),
      onsetConfig: { flapsLever: s.flapsLever, gearDown: s.gearDown },
      chips: shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
    };
    st.onsetAltFt = altFt;
    run.items = itemsAtOnset(drill.items, varsOf(run, v, ap));
  }
  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    const since = run.t - run.onsetT;
    if (run.called === null && since <= CHIPS_S) {
      const call = v.taps[0];
      if (call !== undefined) {
        run.called = call;
        if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
      } else chips = run.chips;
    }
    st.minAltFt = Math.min(st.minAltFt, altFt);
    if (s.alpha >= stallAlpha(p, s)) st.stalledS += dt;
    if (st.outT === null && st.quietS >= STALL_OUT_S) st.outT = since;
    if (st.outT !== null && st.secondT === null && warning) st.secondT = since;
    const out = st.outT !== null;
    if (st.thrustT === null && v.lever > THRUST_UP_LEVER) {
      st.thrustT = since;
      st.thrustInStall = !out;
    }
    if (!out && v.lever >= 1 - DETENT) st.togaInStall = true;
    if (st.flap1T === null && s.flapsLever >= 1) st.flap1T = since;
    if (out && !s.onGround && !s.crashed) {
      const nz = (s.vTAS * (s.gamma - st.prevGamma)) / dt / PHYS.g + Math.cos(s.gamma);
      st.maxNzOut = Math.max(st.maxNzOut, nz / Math.max(Math.cos(s.phi), 0.3));
    }
    const casKt = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
    const recovering = out && !warning && run.vsFpm > 0 && casKt >= characteristicSpeeds(p, s).vlsKt;
    st.recoveredS = recovering ? st.recoveredS + dt : 0;
    if (s.alphaProt) run.alphaProtS += dt;
    run.items = itemsStep(drill.items, run.items, varsOf(run, v, ap), run.events, since, true);
  }
  st.prevGamma = s.gamma;
  run.stall = st;
  if (!run.done) {
    run.done = run.crashed || st.recoveredS >= STALL_RECOVERED_S || run.t >= STALL_MAX_RUN_S;
  }
  return { run, windshear: false, wsAhead: null, pwsIcon: false, say, chips, traffic: null, raSectors: null };
}
