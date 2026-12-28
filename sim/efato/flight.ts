// The take-off with an engine failure, stepped on the game's flight model of
// the aircraft chosen (sim/aircraft) without changing it: the model has both engines as one, so
// here the dead engine's share comes off the thrust, and its yaw is a
// rudder the pilot did not ask for, the rudder needed to cancel it. The
// rest follows from the model's own rudder: the nose swings, the side force
// turns the path, on the runway the aircraft leaves the centreline. Pure.
import { DETENT, thrustFraction, thrustRatings } from "../aircraft/engines";
import { radioHeightOr } from "../aircraft/gear";
import { groundState, step } from "../aircraft/integrator";
import type { AircraftProfile } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import { gameProfile } from "../aircraft/profiles/game";
import { characteristicSpeeds } from "../aircraft/speeds";
import type { AircraftState } from "../aircraft/state";
import { applyCommand, autoflightStep, initialAutoflight, type AutoflightContext, type AutoflightOutput } from "../autoflight/autoflight";
import type { Command } from "../content/schema";
import { D2R, KT_TO_MS, M_TO_FT, MS_TO_KT, R2D } from "../units";
import { isa, tasToCas } from "../world/atmosphere";
import { runwayFrame, type RunwayILS } from "../world/ils";
import { GAME_ILS, MALE_35_LDA_M } from "../world/runways";
import { TAKEOFF, TECHNIQUE, type EfatoAircraft, type EfatoKind, type Side } from "./technique";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lag = (v: number, target: number, tau: number, dt: number) => v + (target - v) * (1 - Math.exp(-dt / tau));

// The speeds, weights and levers, the A320's for both; how each answers is
// its own (gameProfile, in flightStep).
export const P = A320CEO_CFM56;
// The game's runway, flat: its terrain ends with the island, and the climb
// out over the sea would lose the radio height it is judged on.
export const EFATO_ILS: RunwayILS = { ...GAME_ILS, ground: undefined };
export const RUNWAY_HALF_WIDTH_M = 22.5;
const START_ALONG_M = 90; // past the threshold, on the centreline

// When the engine fails: at a speed on the runway (V1 or just after), or at
// a radio height once airborne.
export type FailureAt = { on: "RUNWAY"; kt: number } | { on: "AIR"; raFt: number };
export type EfatoPlan = {
  aircraft: EfatoAircraft;
  kind: EfatoKind;
  side: Side;
  at: FailureAt;
  // The coach says what comes next, and why; without it, only the crew.
  coached: boolean;
  // A guarded control the pilot monitoring first puts a hand on the wrong
  // side for (none: null), and a fire the first agent does not put out.
  slip: "MASTER" | "FIRE_PB" | null;
  secondAgent: boolean;
};
// What has been done to the failed engine, and to the good one by mistake.
export type Cuts = { lever: boolean; master: boolean; wrongMaster: boolean };
export const NO_CUTS: Cuts = { lever: false, master: false, wrongMaster: false };

// Yaw: with TOGA on one engine and the other dead, this share of full rudder
// holds the aircraft straight at V2; it grows as the speed drops (VMCG and
// VMCA are where full rudder no longer does) and falls as it rises. An
// estimate, for the game.
const ASYM_AT_V2 = 0.55;
const ASYM_MAX = 1.3;
// On the runway: strong enough that a failure at V1 left alone leaves it.
export const ASYM_GROUND = 1.1;
// Hands off, normal law lets the aircraft bank about 5° toward the dead
// engine and holds it there (A320 FCTM AO-020).
const HANDS_OFF_BANK_DEG = 5;
// Extra drag of the sideslip not taken out, per radian squared, and of a
// dead engine (estimates).
const SLIP_CD = 0.35;
const DEAD_ENGINE_CD = 0.002;
// A dead engine's N1: windmilling, or barely turning with damage.
const WINDMILL_N1 = 0.12;
const SEIZED_N1 = 0.03;

// The engine that failed, since `t`: its N1 (0..1, as the state's). A fire
// leaves it its thrust until the lever or the master.
export type DeadEngine = { t: number; n1: number };

export type Flight = {
  t: number;
  s: AircraftState;
  af: AutoflightOutput;
  dead: DeadEngine | null;
  trim: number; // the rudder trim, −1..1 of full rudder, right +
  trimHeldS: number;
  rudder: number; // the rudder in all, right +
  need: number; // the rudder that would centre the index
  liveDead: boolean; // the good engine shut down: no thrust at all
};

export type FlightControls = {
  stickX: number;
  stickY: number;
  lever: number;
  // The pedals, −1..1; null with the feet off them (the rudder is the trim's).
  pedals: number | null;
  trim: -1 | 0 | 1;
  trimReset?: boolean;
  // EFATO level-off height in ft AGL. The cleared altitude stays in the window.
  levelFt?: number;
  openClimb?: boolean;
  flapsLever: number;
  gearDown: boolean;
};

export const HANDS_OFF: FlightControls = {
  stickX: 0,
  stickY: 0,
  lever: P.leverMct,
  pedals: null,
  trim: 0,
  flapsLever: 2,
  gearDown: true,
};

export type Readings = {
  casKt: number;
  heightFt: number; // the CG above the runway
  raFt: number;
  crossM: number; // off the centreline, right +
  alongM: number; // past the threshold
  headingErrDeg: number; // off the runway's course, right +
  trackErrDeg: number;
  pitchDeg: number;
  bankDeg: number;
  slipDeg: number; // the index: 0 centred, + the index right (push right)
  fKt: number;
  sKt: number;
  greenDotKt: number;
};

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
export const COURSE_DEG = GAME_ILS.runwayCourseRad * R2D;
const ELEV_M = GAME_ILS.thresholdElevation_m;

export const casOf = (s: AircraftState) => tasToCas(Math.max(0, s.vTAS), -s.z) * MS_TO_KT;

export function readings(f: Flight): Readings {
  const { s } = f;
  const { along_m, cross_m } = runwayFrame(s, EFATO_ILS);
  const c = characteristicSpeeds(P, s, TAKEOFF.v2Kt);
  return {
    casKt: casOf(s),
    heightFt: (-s.z - ELEV_M) * M_TO_FT,
    raFt: radioHeightOr(P, s, ELEV_M),
    crossM: -cross_m,
    alongM: -along_m,
    headingErrDeg: wrap180((s.psi + (s.beta ?? 0)) * R2D - COURSE_DEG),
    trackErrDeg: wrap180(s.psi * R2D - COURSE_DEG),
    pitchDeg: s.theta * R2D,
    bankDeg: s.phi * R2D,
    slipDeg: s.onGround ? 0 : -(s.beta ?? 0) * R2D,
    fKt: c.fKt ?? 0,
    sKt: c.sKt ?? 0,
    greenDotKt: c.greenDotKt,
  };
}

const CTX: AutoflightContext = {
  perf: {
    v2Kt: TAKEOFF.v2Kt,
    vappKt: 135,
    flexTempC: TAKEOFF.flexTempC,
    thrRedAglFt: TAKEOFF.eoAccFt,
    accAglFt: TAKEOFF.eoAccFt,
    gaThrRedAglFt: Infinity,
    gaAccAglFt: Infinity,
    speedLimitKt: 250,
    speedLimitAltFt: 10_000,
    climbKt: 250,
    climbMach: 0.78,
    cruiseAltFt: 30_000,
    cruiseMach: 0.78,
    descentKt: 250,
    descentMach: 0.78,
  },
  env: { groundElevM: ELEV_M },
};
// An engine out: no automatic acceleration nor thrust reduction, the crew
// levels off themselves (A320 FCOM PRO-ABN-10).
const CTX_OUT: AutoflightContext = { ...CTX, perf: { ...CTX.perf, thrRedAglFt: Infinity, accAglFt: Infinity } };
export const contextOf = (f: Flight) => (f.dead ? CTX_OUT : CTX);

function atRest(): Flight {
  const s0 = groundState(P, {
    mass: TAKEOFF.massKg,
    headingDeg: COURSE_DEG,
    elevM: ELEV_M,
    conf: "2",
    autobrake: "MAX",
    spoilersArmed: true,
    flexFrac: TAKEOFF.flexFrac,
  });
  const s: AircraftState = {
    ...s0,
    x: GAME_ILS.thresholdX_m + START_ALONG_M * Math.cos(GAME_ILS.runwayCourseRad),
    y: GAME_ILS.thresholdY_m + START_ALONG_M * Math.sin(GAME_ILS.runwayCourseRad),
  };
  const af = initialAutoflight({ headingDeg: Math.round(COURSE_DEG), altitudeFt: TAKEOFF.clearedFt });
  return { t: 0, s, af: { af }, dead: null, trim: 0, trimHeldS: 0, rudder: 0, need: 0, liveDead: false };
}

// The game starts on the take-off roll at 70 kt, the thrust set: rolled
// there once from rest, so everything in the state agrees, and kept.
export const START_KT = 70;
let rolling: { f: Flight; rolledS: number } | null = null;
function start() {
  if (rolling) return rolling;
  let f = atRest();
  const plan: EfatoPlan = { aircraft: "A320", kind: "FLAMEOUT", side: "L", at: { on: "AIR", raFt: Infinity }, coached: false, slip: null, secondAgent: false };
  while (casOf(f.s) < START_KT && f.t < 60) f = flightStep(f, plan, HANDS_OFF, [], NO_CUTS, 1 / 60);
  rolling = { f: { ...f, t: 0 }, rolledS: f.t };
  return rolling;
}
export const flightInit = (): Flight => start().f;
// How long the take-off thrust has been on, s (it is limited to 10 min).
export const thrustS = (f: Flight) => f.t + start().rolledS;

// The dead engine's thrust, as a share of the live one's.
const deadShare = (f: Flight) =>
  f.dead ? clamp(thrustFraction(P, f.dead.n1) / Math.max(0.05, thrustFraction(P, f.s.n1)), 0, 1) : 1;

const failed = (at: FailureAt, r: Readings, s: AircraftState) =>
  at.on === "RUNWAY" ? r.casKt >= at.kt : !s.onGround && r.raFt >= at.raFt;

// One step of the flight.
export function flightStep(
  f: Flight,
  plan: EfatoPlan,
  c: FlightControls,
  commands: readonly Command[],
  cuts: Cuts,
  dt: number
): Flight {
  const r = readings(f);
  const s0 = f.s;
  const t = f.t + dt;
  // --- The engine ---
  let dead = f.dead;
  let af0 = f.af.af;
  if (!dead && failed(plan.at, r, s0)) {
    dead = { t, n1: s0.n1 };
    // SRS keeps the speed the engine failed at, from V2 to V2 + 15.
    af0 = { ...af0, srsTargetKt: clamp(r.casKt, TAKEOFF.v2Kt, TAKEOFF.v2Kt + 15) };
  }
  if (dead) {
    const burning = plan.kind === "FIRE" && !cuts.master;
    const to = plan.kind === "DAMAGE" ? SEIZED_N1 : !burning ? WINDMILL_N1 : cuts.lever ? P.n1Idle : s0.n1;
    dead = { ...dead, n1: burning && !cuts.lever ? to : lag(dead.n1, to, plan.kind === "DAMAGE" ? 0.6 : 1.4, dt) };
  }
  const liveDead = f.liveDead || cuts.wrongMaster;
  const g: Flight = { ...f, dead };
  const share = deadShare(g);

  // --- Its yaw: the rudder that would cancel it ---
  const { rho } = isa(-s0.z);
  const toga = thrustRatings(P, Math.max(1, s0.vTAS), rho).toga / 2;
  const liveN = liveDead ? 0 : thrustFraction(P, s0.n1) * toga;
  const q = Math.max(0.5 * rho * s0.vTAS * s0.vTAS, 1);
  const v2 = TAKEOFF.v2Kt * KT_TO_MS;
  const ref = (thrustRatings(P, v2, rho).toga / 2) / (0.5 * rho * v2 * v2);
  const pull = plan.side === "L" ? 1 : -1; // the rudder it asks for
  const need = dead ? pull * clamp((ASYM_AT_V2 * ((liveN * (1 - share)) / q)) / ref, 0, ASYM_MAX) : 0;

  // --- The autoflight ---
  const ctx = dead ? CTX_OUT : CTX;
  for (const cmd of commands) af0 = applyCommand(P, af0, s0, cmd, ctx);
  const flown = gameProfile(plan.aircraft);
  // Use the real ALT hold law at the captured height on the A350 (Efato
  // p.6). During level-off the managed acceleration target replaces SRS.
  // Keep the pilot's FCU windows intact, including a speed preselection.
  const windows = af0.fcu;
  if (c.levelFt !== undefined) {
    const hold = plan.aircraft === "A350";
    af0 = {
      ...af0,
      vertical: hold ? "ALT" : "V/S",
      fcu: {
        ...windows,
        altitudeFt: hold ? c.levelFt + ELEV_M * M_TO_FT : windows.altitudeFt,
        speedManaged: false,
        speedKt: windows.speedManaged ? TAKEOFF.initialClimbKt : windows.speedKt,
      },
    };
  }
  const af = autoflightStep(flown, af0, s0, { lever: c.lever, stickX: c.stickX, stickY: c.stickY }, ctx, dt);
  if (c.levelFt !== undefined) {
    af.af.fcu = windows;
    if (af.speed) af.speed.managed = windows.speedManaged;
  }
  // With one engine, MCT is the active upper detent. The integrator
  // already limits the demand to the actual lever (engines.ts).
  if (
    dead &&
    c.openClimb &&
    s0.flexFrac === 0 &&
    Math.abs(c.lever - P.leverMct) < DETENT &&
    af.af.vertical === "OP CLB" &&
    af.af.athr === "ARMED" &&
    s0.thrustLock === "NONE"
  ) {
    af.af.athr = "ACTIVE";
    af.af.thrustMode = "THR MCT";
    af.athr = 1;
  }
  const ap = af.af.ap1 || af.af.ap2;

  // --- The rudder: the trim, and the pedals over it ---
  const tr = TECHNIQUE[plan.aircraft].trim;
  let trim = f.trim;
  const trimHeldS = c.trim !== 0 ? f.trimHeldS + dt : 0;
  if (ap) {
    // The autopilot trims for itself (the manual trim is off with it).
    trim += clamp(need - trim, -tr.fast * dt, tr.fast * dt);
  } else if (c.trimReset) {
    trim -= clamp(trim, -0.15 * dt, 0.15 * dt);
  } else if (c.trim !== 0) {
    trim = clamp(trim + c.trim * (trimHeldS > tr.fastAfterS ? tr.fast : tr.slow) * dt, -1, 1);
  }
  // The AP takes up the existing deflection while its trim runs. No
  // discontinuity on engagement, and no instantaneous correction of yaw.
  const rudder = ap ? f.rudder + clamp(need - f.rudder, -tr.fast * dt, tr.fast * dt) : c.pedals === null ? trim : clamp(c.pedals, -1, 1);
  const net = rudder - need * (s0.onGround ? ASYM_GROUND : 1);

  // --- The thrust left, less the drag of the slip and the dead engine ---
  const beta = s0.beta ?? 0;
  const drag = q * P.S * (SLIP_CD * beta * beta + (dead ? DEAD_ENGINE_CD * (1 - share) : 0));
  const full = Math.max(1, thrustFraction(P, s0.n1) * 2 * toga);
  const factor = liveDead ? 0.001 : clamp((1 + share) / 2 - drag / full, 0.05, 1);
  const p: AircraftProfile = factor === 1 ? flown : { ...flown, thrustStatic: flown.thrustStatic * factor };

  // --- The bank it settles at, hands off ---
  const lean = -Math.sign(need) * HANDS_OFF_BANK_DEG * D2R * clamp(Math.abs(net) / ASYM_AT_V2, 0, 1);
  const outward = !s0.onGround && !ap && Math.sign(net) === -Math.sign(need) && need !== 0 ? lean : 0;
  const rolling = outward !== 0 && (lean - s0.phi) * Math.sign(lean) > 0 ? (lean - s0.phi) * 0.45 : 0;

  // The lever at CL or TOGA in flight ends the FLX thrust: back in its
  // detent it is MCT (A320 FCTM AO-020: "move to CL and back to MCT").
  const outOfFlex = c.lever <= P.leverCl + DETENT || c.lever >= 1 - DETENT;
  const s1 = !s0.onGround && s0.flexFrac > 0 && outOfFlex ? { ...s0, flexFrac: 0 } : s0;
  const s = step(
    p,
    s1,
    {
      stickX: s0.onGround ? 0 : c.stickX, // the pedals steer
      stickY: c.stickY,
      thrust: c.lever,
      flapsLever: c.flapsLever,
      gearDown: c.gearDown,
      rudder: clamp(net, -1, 1),
      ap: af.ap,
      athr: af.athr,
      athrOff: af.athrOff,
    },
    dt,
    // The gust that rolls it: the law takes out half (integrator.ts).
    { groundElevM: ELEV_M, wind: { n: 0, e: 0, u: 0, p: rolling * 2 } }
  );
  return { t, s, af, dead, trim, trimHeldS, rudder, need, liveDead };
}

export const runwayLeftM = (r: Readings) => MALE_35_LDA_M - r.alongM;
