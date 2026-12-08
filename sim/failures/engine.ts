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
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, NM_TO_M, R2D } from "../units";
import { microburstAir, microburstAhead } from "../world/microburst";
import type { RunwayILS } from "../world/ils";
import { GAME_ILS } from "../world/runways";
import type { RaSectors, TrafficPlot } from "../world/traffic";
import { STILL_AIR, type AirMotion } from "../world/wind";
import { DRILLS, PRECAUTION_GATE_FT, rng, type PrecautionGate } from "./catalog";
import { itemsAtOnset, itemsStep, type ItemState, type Vars } from "./check";
import type { CalloutId, FailureId, FailurePlan, WsAhead } from "./types";
import { TCAS_RUN_INIT, tcasRunStep, type TcasRun } from "./tcas";
import { DETECT_INIT, detectStep, F_CLEAR, type WindshearDetect } from "./windshear";
import { cautionOn, gpwsNow, GS_HARD_EVERY_S, GS_SOFT_EVERY_S, type GpwsNow } from "./gpws";
import { tadAlert, TAD_HOLD_S, type TadLevel } from "./terrain";
import { tasToCas } from "../world/atmosphere";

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
  // The terrain drills: the alerts and what was done (absent before 8 Dec
  // 2026's runs: the others).
  terrain?: TerrainRun | null;
};

// The terrain drills as they run: the EGPWS look-ahead's caution and
// warning over the ridge (EGPWS_TERRAIN), or a GPWS caution on final.
// Times are run times (s since the run began).
export type TerrainRun = {
  tad: TadLevel | null; // the look-ahead's alert now
  tadOffS: number; // how long its condition has been clear
  cautionT: number | null; // the first TERRAIN AHEAD
  warningT: number | null; // the first TERRAIN AHEAD PULL UP
  warningEndT: number | null; // the warning stopped (after it came)
  cautionEndT: number | null; // the caution stopped without a warning
  nextSayT: number; // the voice's next repetition
  // The warning's memory items, since the warning: full back stick first
  // reached, and then held; the bank; the speedbrake lever.
  fullBackT: number | null;
  heldS: number;
  backS: number; // the warning's time since full back stick was first reached
  maxBankDeg: number;
  // The caution heeded: the descent stopped, since the caution.
  stopT: number | null;
  // The least height above the ground after the first alert (ft).
  minClearFt: number;
  // A GPWS caution: when it came and was silenced (its condition clear
  // for 1 s), since it; PULL UP reached; back within a dot of the
  // glideslope; stable at 500 ft (V/S and the glideslope's dots then).
  alertT: number | null;
  quietS: number;
  silencedT: number | null;
  pullUp: boolean;
  onBeamT: number | null;
  at500: { vsFpm: number; gsDots: number | null; toga: boolean } | null;
  flapsStepT: number | null;
  flapsSteps: number;
  climbT: number | null; // positive climb after TOGA, since the alert
  gpws: GpwsNow | null;
};

export const TERRAIN_RUN_INIT: TerrainRun = {
  tad: null,
  tadOffS: 0,
  cautionT: null,
  warningT: null,
  warningEndT: null,
  cautionEndT: null,
  nextSayT: 0,
  fullBackT: null,
  heldS: 0,
  backS: 0,
  maxBankDeg: 0,
  stopT: null,
  minClearFt: Infinity,
  alertT: null,
  quietS: 0,
  silencedT: null,
  pullUp: false,
  onBeamT: null,
  at500: null,
  flapsStepT: null,
  flapsSteps: 0,
  climbT: null,
  gpws: null,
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
    terrain: plan.ridge || plan.gpws ? TERRAIN_RUN_INIT : null,
  };
}

// The run has given its alert: the memory items' (the reactive WINDSHEAR,
// the red W/S AHEAD), or the amber caution (the precautions).
export const failureAlerted = (run: FailureRun | null) => run !== null && (run.onsetT !== null || run.amberT !== null);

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
  // The terrain drills: the speedbrake lever (0..1), the ILS receivers'
  // deviations (+ below the glideslope; null without a valid signal).
  speedbrakeLever?: number;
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
  // The terrain drills: the GPWS pushbutton's lights (GPWS red for the
  // terrain alerts and modes 1-4, G/S amber for mode 5) and the look-ahead's
  // alert, for the ND; absent for the others.
  gpwsLight?: "GPWS" | "G/S" | null;
  terrainAhead?: TadLevel | null;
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
  if (run0.tcas !== null && run0.plan.traffic !== null) return tcasFailureStep(run0, v);
  if (run0.terrain && run0.plan.ridge) return egpwsFailureStep(run0, v);
  if (run0.terrain && run0.plan.gpws) return gpwsFailureStep(run0, v);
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
    speedbrakeOut: (v.speedbrakeLever ?? 0) > 0.05,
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


// ---- The terrain drills (decided 8 Dec 2026, the user) ----

// The debrief comes this long after the warning (or the caution) stopped,
// climbing; at the latest this long after the run began.
const TERRAIN_AFTER_S = 10;
const TERRAIN_MAX_S = 180;
// The voices: TERRAIN AHEAD every 7 s while the caution holds (Honeywell);
// TERRAIN AHEAD PULL UP over and over while the warning does.
export const TERRAIN_AHEAD_EVERY_S = 7;
export const PULL_UP_EVERY_S = 2.6;

const tapChips = (run: FailureRun, v: FailureView, since: number): CalloutId[] | null => {
  const drill = DRILLS[run.onsetBy!];
  if (drill.noChips || run.called !== null || since > CHIPS_S) return null;
  const call = v.taps[0];
  if (call === undefined) return run.chips;
  run.called = call;
  if (call === drill.callout) run.events = [...run.events, `callout:${drill.callout}`];
  return null;
};

const onsetOf = (run: FailureRun, v: FailureView, id: FailureId, raFt: number, ap: boolean): FailureRun => {
  const drill = DRILLS[id];
  const r: FailureRun = {
    ...run,
    onsetT: run.t,
    onsetBy: id,
    onsetRaFt: raFt,
    onsetConfig: { flapsLever: v.s.flapsLever, gearDown: v.s.gearDown },
    chips: drill.noChips ? [] : shuffled([drill.callout, ...drill.distractors], run.plan.seed + Math.round(run.t)),
  };
  r.items = itemsAtOnset(drill.items, varsOf(r, v, ap));
  return r;
};

// Clear of the ridge: past its crest, or well above it (its crest and
// 1,000 ft), so the debrief has the clearance over it.
function overRidge(run: FailureRun, v: FailureView): boolean {
  const r = run.plan.ridge!;
  const ils = v.ils ?? GAME_ILS;
  const c = ils.runwayCourseRad;
  const out = -((v.s.x - ils.thresholdX_m) * Math.cos(c) + (v.s.y - ils.thresholdY_m) * Math.sin(c)) / NM_TO_M;
  return out < r.crestNm - r.sigmaNm || -v.s.z * M_TO_FT >= r.crestFt + 1000;
}

// EGPWS_TERRAIN: the look-ahead over the ridge, its voices, the memory
// items at the warning (or the caution heeded), the end of the run.
function egpwsFailureStep(run0: FailureRun, v: FailureView): FailureOut {
  const { s, af, dt } = v;
  let run: FailureRun = { ...run0, t: run0.t + dt };
  const say: FailurePhrase[] = [];
  const ils = v.ils ?? GAME_ILS;
  const raFt = radioHeightOr(v.p, s, v.groundElevM);
  const ap = af.ap1 || af.ap2;
  const vs = verticalSpeed(s);
  run.vsFpm = vs * MS_TO_FPM;
  run.crashed = run.crashed || s.crashed;
  const raw = tadAlert(run.plan.ridge!, ils, {
    x: s.x,
    y: s.y,
    altM: -s.z,
    gsMs: groundSpeed(s),
    trackRad: groundTrack(s),
    vsMs: vs,
    airborne: !s.onGround,
  });
  const tr: TerrainRun = { ...run.terrain! };
  tr.tadOffS = raw === null ? tr.tadOffS + dt : 0;
  const prev = tr.tad;
  const level = run.done || run.crashed ? null : (raw ?? (prev !== null && tr.tadOffS < TAD_HOLD_S ? prev : null));
  tr.tad = level;
  if (level !== null) {
    if (level !== prev || run.t >= tr.nextSayT) {
      say.push(level === "WARNING" ? "TERRAIN AHEAD PULL UP" : "TERRAIN AHEAD");
      tr.nextSayT = run.t + (level === "WARNING" ? PULL_UP_EVERY_S : TERRAIN_AHEAD_EVERY_S);
    }
    if (tr.cautionT === null) tr.cautionT = run.t;
    if (run.amberT === null) {
      run.amberT = run.t;
      run.amberRaFt = raFt;
    }
  }
  if (level === "WARNING") {
    tr.warningEndT = null;
    if (tr.warningT === null) {
      tr.warningT = run.t;
      run = onsetOf(run, v, "EGPWS_TERRAIN", raFt, ap);
    }
  } else if (prev === "WARNING" && tr.warningEndT === null) {
    tr.warningEndT = run.t;
  }
  if (level !== null) tr.cautionEndT = null;
  else if (prev !== null && tr.cautionEndT === null) tr.cautionEndT = run.t;
  if (tr.cautionT !== null && !s.onGround) tr.minClearFt = Math.min(tr.minClearFt, (-s.z - v.groundElevM) * M_TO_FT);

  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    const since = run.t - run.onsetT;
    chips = tapChips(run, v, since);
    if (run.togaT === null && v.lever >= 1 - DETENT) run.togaT = since;
    const back = v.stickY >= FULL_BACK;
    if (tr.fullBackT === null && back) tr.fullBackT = since;
    if (level === "WARNING") {
      if (tr.fullBackT !== null) {
        tr.backS += dt;
        if (back) tr.heldS += dt;
      }
      tr.maxBankDeg = Math.max(tr.maxBankDeg, Math.abs(s.phi * R2D));
    }
    if (!s.onGround) run.minRaFt = Math.min(run.minRaFt, raFt);
    if (s.alphaProt) run.alphaProtS += dt;
    run.items = itemsStep(DRILLS.EGPWS_TERRAIN.items, run.items, varsOf(run, v, ap), run.events, since, true);
    run.done =
      run.crashed ||
      (tr.warningEndT !== null && run.t - tr.warningEndT >= TERRAIN_AFTER_S && run.vsFpm > 0 && overRidge(run, v)) ||
      since >= TERRAIN_MAX_S;
  } else if (tr.cautionT !== null && !run.done) {
    // The caution heeded: the descent stopped, then clear of it, climbing.
    if (tr.stopT === null && run.vsFpm >= 0) tr.stopT = run.t - tr.cautionT;
    run.done =
      run.crashed ||
      (tr.cautionEndT !== null && run.t - tr.cautionEndT >= TERRAIN_AFTER_S && run.vsFpm >= 0 && overRidge(run, v)) ||
      run.t - tr.cautionT >= TERRAIN_MAX_S;
  } else if (!run.done) {
    run.done = run.crashed || run.t >= TERRAIN_MAX_S;
  }
  run.terrain = tr;
  return {
    run,
    windshear: false,
    wsAhead: null,
    pwsIcon: false,
    say,
    chips,
    traffic: null,
    raSectors: null,
    gpwsLight: level !== null ? "GPWS" : null,
    terrainAhead: level,
  };
}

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
  const tr: TerrainRun = { ...run.terrain!, gpws: g };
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
    run = onsetOf(run, v, run.plan.id, raFt, ap);
  }
  let chips: CalloutId[] | null = null;
  if (run.onsetT !== null && !run.done) {
    const since = run.t - run.onsetT;
    chips = tapChips(run, v, since);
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
    run.items = itemsStep(DRILLS[run.onsetBy!].items, run.items, varsOf(run, v, ap), run.events, since, true);
    run.done =
      run.crashed ||
      (run.tdT !== null && since - run.tdT >= AFTER_TOUCHDOWN_S) ||
      (tr.climbT !== null && since - tr.climbT >= TERRAIN_AFTER_S) ||
      since >= MAX_RUN_S;
  } else if (!run.done) {
    run.done = run.crashed || run.t >= MAX_RUN_S || (s.onGround && run.t > 5);
  }
  run.terrain = tr;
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
    terrainAhead: null,
  };
}
