import { D2R, FT_TO_M, M_TO_FT, MS_TO_FPM, MS_TO_KT, PHYS, R2D } from "../units";
import { casToTas, isa, tasToCas } from "../world/atmosphere";
import type { AirMotion } from "../world/wind";
import {
  aeroAt,
  aoaLimitsFor,
  confIndex,
  flapsLeverFor,
  thresholdEas,
  vlsFactorFor,
} from "./aero";
import {
  DETENT,
  engines,
  idleFor,
  leverForThrust,
  n1ForFraction,
  thrustFraction,
  thrustRatings,
} from "./engines";
import { flightPathAngle } from "./kinematics";
import type { Aero } from "./aero";
import {
  lowEnergyThresholdKt,
  type AircraftProfile,
  type AutobrakeMode,
  type ConfId,
  type FlareSpec,
  type PitchRateLawSpec,
} from "./profile";
import type { AircraftState, FlareLawState, GearState } from "./state";
import { SYSTEMS_DEFAULT, systemsStep, type Systems } from "./systems";
import {
  groundEffect,
  mainFreeHeight,
  mainWheelHeight,
  mainWheelSink,
  noseDownPitch,
  noseWheelHeight,
  radioHeightOr,
  staticCgHeight,
  strutForce,
  tailHeight,
  tailStrikePitch,
} from "./gear";

export { aoaLimits, liftSlope } from "./aero";
export { thrustRatings } from "./engines";
export { characteristicSpeeds, isStalled, speedTapeSpeeds } from "./speeds";

export type Inputs = {
  stickX: number; // -1..1, right = +roll
  stickY: number; // -1..1, pull-back (+) = nose up (more nz)
  thrust: number; // 0 IDLE … 1 TOGA; −1..0 reverse (MAX REV at −1), ground only
  // Systems (profiles without them ignore these). Omitted = unchanged.
  flapsLever?: number; // 0, 1, 2, 3, 4 = FULL
  gearDown?: boolean;
  speedbrakeLever?: number; // 0 RET … 1 FULL
  spoilersArmed?: boolean;
  autobrake?: AutobrakeMode;
  // A press of an AUTO BRK pushbutton this step: the armed mode's own
  // disarms it, another arms that mode (systems.ts).
  autobrakePb?: Exclude<AutobrakeMode, "OFF">;
  brakes?: number; // 0..1, both pedals
  // The wheel brakes as a failure leaves them (sim/failures/brakes.ts): the
  // friction they give, as a share of all there is, in place of the pedals'
  // and the autobrake's; the nose-wheel steering off (A/SKID & N/W STRG
  // OFF: the rudder alone steers, as its speed allows); a yaw from uneven
  // braking or a burst tyre (rad/s, right +). Absent: the brakes work.
  wheelBrakes?: { share: number; nwsOff: boolean; yawRate: number };
  rudder?: number; // −1..1, the right pedal (+) yaws the nose right (profiles with a rudder)
  flexFrac?: number; // FLX thrust / TOGA from the FLEX TEMP (set on the ground)
  // Autoflight orders (sim/autoflight). With the autopilot engaged, its load
  // factor and roll-rate demands replace the sidestick's; the protections
  // still apply. With the autothrust active, its thrust demand (fraction of
  // TOGA) replaces the lever's, which still sets the maximum.
  ap?: { nz: number; rollRate: number };
  athr?: number;
  // The A/THR was disconnected this step (instinctive pushbutton or the
  // FCU's A/THR): cancels TOGA LK on profiles with togaLkClearByAthrOff.
  athrOff?: boolean;
  // The flight controls' law: alternate (a failure: the STALL RECOVERY
  // drill) takes away α-prot, α-floor and the pitch-attitude protection,
  // and lets the aircraft stall (the profile's StallSpec). Absent: normal.
  law?: "ALTERNATE";
};

// Where the aircraft is flying: the ground elevation under it (runway or
// terrain), so the model knows its height and where the ground is, and the
// air's motion at this step (sim/world/wind.ts); no wind is still air. The
// state carries the last step's wind, so a start state in a wind must carry
// it too, or the first step meets it as a gust.
export type Env = { groundElevM: number; wind?: AirMotion };
export const SEA_LEVEL: Env = { groundElevM: 0 };

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

const moveToward = (v: number, target: number, maxDelta: number) =>
  v + clamp(target - v, -maxDelta, maxDelta);

const lag = (v: number, target: number, tau: number, dt: number) =>
  v + (target - v) * (1 - Math.exp(-dt / tau));

const TWO_PI = Math.PI * 2;
const wrap2pi = (x: number) => ((x % TWO_PI) + TWO_PI) % TWO_PI;

// The lift coefficient at an α: linear up to the stall's CL, then falling
// with the degrees beyond it (StallSpec), to its floor.
export function liftCoefficient(p: AircraftProfile, ae: Aero, alpha: number): number {
  const CL = (alpha - ae.alpha0) * ae.cla;
  const st = p.stall;
  if (!st || CL <= ae.clStall) return CL;
  const excessDeg = (alpha - ae.alpha0 - ae.clStall / ae.cla) * R2D;
  return ae.clStall * Math.max(st.liftFloor, 1 - st.liftLossPerDeg * excessDeg);
}

// The degrees of α beyond the stall's (0 below it).
export function stallExcessDeg(ae: Aero, alpha: number): number {
  return Math.max(0, (alpha - ae.alpha0 - ae.clStall / ae.cla) * R2D);
}

// The gear in the air: shock absorbers extended, nothing on the ground.
const AIRBORNE_GEAR: GearState = {
  strut: 0,
  vz: 0,
  load: 0,
  noseDown: false,
  tailStrike: false,
  sinkFpm: 0,
};

// Numeric guard only; the pitch-attitude protection keeps γ far inside it.
const GAMMA_LIMIT = 60 * D2R;
// With the nose-wheel steering off, the rudder steers fully down to this
// ground speed (about 80 kt), less below it (an estimate, for the game).
const RUDDER_STEER_MS = 40;

// What the lateral law's roll-rate feedback leaves of a rolling gust
// (estimate).
const ROLL_GUST_LEFT = 0.5;

// Dead band (output rescaled to start from zero at its edge), then the
// non-linear gearing: fine control near neutral, full authority at the stop.
function shapeStick(p: AircraftProfile, v: number, expo = p.stickExpo): number {
  const a = Math.abs(clamp(v, -1, 1));
  if (a < p.stickDeadband) return 0;
  const x = (Math.sign(v) * (a - p.stickDeadband)) / (1 - p.stickDeadband);
  return (1 - expo) * x + expo * x * x * x;
}

type AoaLimits = ReturnType<typeof aoaLimitsFor>;

// Linear interpolation in a table of [x, y] rows, flat beyond its ends.
function interp(table: readonly (readonly [number, number])[], x: number): number {
  if (x <= table[0][0]) return table[0][1];
  for (let k = 1; k < table.length; k++) {
    const [x1, y1] = table[k];
    if (x <= x1) {
      const [x0, y0] = table[k - 1];
      return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
    }
  }
  return table[table.length - 1][1];
}

export function initialFlareLaw(theta: number, mode: FlareLawState["mode"]): FlareLawState {
  return { mode, thetaFilt: theta, rampDegS: 0, weight: 0, refDeg: theta * R2D, cmdDeg: theta * R2D };
}

// One step of the flare law (A320 ELAC, after FlyByWire's A32NX
// PitchNormalLaw): its mode, the memorised attitude and its ramp to the
// target, the law's weight in the pitch order, and the load factor it
// orders (null while it has no weight). With the autopilot engaged the
// modes run on but the law stays out, as the autopilot flies the path.
function flareLawStep(
  fl: FlareSpec,
  s: AircraftState,
  c: { raFt: number; stickY: number; nRef: number; tasKt: number; ap: boolean; dt: number }
): { law: FlareLawState; reference: number | null; nz: number | null } {
  const theta = s.gamma + s.alpha;
  const prev = s.flareLaw ?? initialFlareLaw(theta, "FLIGHT");
  const thetaFilt = lag(prev.thetaFilt, theta, fl.memFilterS, c.dt);
  let { mode, rampDegS, refDeg } = prev;
  if (mode === "FLIGHT" && c.raFt <= fl.memAltFt) {
    mode = "FLARE";
    refDeg = thetaFilt * R2D;
    rampDegS = (Math.max(fl.targetDeg, refDeg) - fl.targetDeg) / fl.rampTimeS;
  } else if (mode !== "FLIGHT" && c.raFt > fl.memAltFt) {
    mode = "FLIGHT";
  }
  if (mode === "FLARE" && c.raFt <= fl.rampAltFt) {
    refDeg = moveToward(refDeg, fl.targetDeg, rampDegS * c.dt);
  }
  const inFlare = mode === "FLARE" && !c.ap;
  const weight = moveToward(
    prev.weight,
    inFlare ? 1 : 0,
    c.dt / (inFlare ? fl.blendInS : fl.blendOutS)
  );
  const thetaDeg = theta * R2D;
  const wanted = clamp(refDeg + c.stickY * fl.stickDeg, -22, 30);
  const cmdDeg =
    prev.weight === 0
      ? wanted
      : moveToward(prev.cmdDeg, lag(prev.cmdDeg, wanted, fl.cmdLagS, c.dt), fl.cmdRateDegS * c.dt);
  return {
    law: { mode, thetaFilt, rampDegS, weight, refDeg, cmdDeg },
    reference: mode === "FLARE" && !c.ap ? refDeg * D2R : null,
    nz:
      weight > 0
        ? c.nRef + interp(fl.gainGPerDeg, c.tasKt) * (cmdDeg - thetaDeg - (s.pitchRate ?? 0) * R2D * (fl.rateDampS ?? 0))
        : null,
  };
}

// α-prot: the stick commands α between α_prot (neutral) and α_max (full
// aft). A speed-trend term lowers α while decelerating (damps the phugoid
// and anticipates), and a washout lowers it at high pitch attitudes.
function alphaProtOrder(
  p: AircraftProfile,
  ae: Aero,
  lim: AoaLimits,
  stickY: number,
  vDotKt: number,
  thetaDeg: number
): number {
  return Math.min(
    lim.alphaMax,
    lim.alphaProt +
      (stickY >= 0
        ? stickY * (lim.alphaMax - lim.alphaProt)
        : stickY * (lim.alphaProt - ae.alpha0)) +
      p.alphaProtSpeedDampDegPerKts * vDotKt * D2R -
      Math.max(0, thetaDeg - p.alphaProtPitchWashoutDeg) * D2R
  );
}

type PitchRateInputs = {
  s: AircraftState;
  ae: Aero;
  lim: AoaLimits;
  qS: number;
  W: number;
  v: number;
  phi: number;
  stickY: number; // shaped
  nRef: number; // load factor that holds the path
  nRefBefore: number; // the same at the previous step's bank
  fwdAuthority: number; // share of the push left by the HSP
  hspG: number | null; // nose-up load factor the HSP adds; null when off
  alphaOrder: number | null; // α-prot's α order
  nzOrder: number | null; // the autopilot's load factor
  // The flare law's load factor and its weight against the C* law
  flareNz: number | null;
  flareWeight: number;
  holdPath: boolean; // neutral stick holds the path (bank within 33°)
  path: number; // flight path over the ground (the air path in still air)
  thetaMaxDeg: number;
  altLaw: boolean; // alternate law: no attitude protection, α free to stall
  dt: number;
};

// One step of the C*-like law (see PitchRateLawSpec). The pitch rate lags
// its command by tauQ and integrates into the attitude; α is the attitude
// minus the flight path, so the lift (and the path) follows the attitude
// over the aircraft's own path lag (≈1.3 s clean at 230 kt, ≈2.2 s in
// CONF 3 at 150 kt), as on the aircraft. Every loop closes on where the
// attitude and α settle once the pitch rate dies away (θ + q·tauQ), which
// makes each of them first order: no overshoot after a release.
function pitchRateLaw(
  p: AircraftProfile,
  law: PitchRateLawSpec,
  c: PitchRateInputs
): { pitchRate: number; theta: number; gammaRef: number } {
  const { s, ae, lim, qS, W, v } = c;
  const g = PHYS.g;
  const theta = s.gamma + s.alpha;
  const q0 = s.pitchRate ?? 0;
  const nz = c.altLaw ? (liftCoefficient(p, ae, s.alpha) * qS) / W : ((s.alpha - ae.alpha0) * ae.cla * qS) / W;
  const gammaDot = (g * (nz * Math.cos(c.phi) - Math.cos(s.gamma))) / v;
  // α for a load factor, never beyond α-max (normal law). At a constant load factor it
  // moves against the dynamic pressure, whose relative rate is qsTrend.
  // In alternate law no α-max: the α that would give it, past the stall
  // too, as deep as the elevator goes.
  const clCap = c.altLaw && p.stall ? (lim.alphaStall + p.stall.maxExcessDeg * D2R - ae.alpha0) * ae.cla : lim.clMax;
  const alphaFor = (n: number) =>
    ae.alpha0 + Math.min((n * W) / Math.max(qS, 1), clCap) / ae.cla;
  const qsTrend = (2 * s.vDot) / v;
  const alphaRef = alphaFor(c.nRef);
  // How fast the 1 g α moves, with the speed and with the bank (the turn
  // compensation): the attitude that holds the path moves with it, so the
  // pitch rate is fed it directly.
  const alphaRefTrend =
    (alphaRef - ae.alpha0) * ((c.nRef / c.nRefBefore - 1) / c.dt - qsTrend);
  const thetaP = theta + q0 * law.tauQ;
  const alphaP = s.alpha + (q0 - gammaDot) * law.tauQ;
  // Pitch rate that takes α to a target: the path's rate plus the closure.
  const toAlpha = (target: number) => gammaDot + law.alphaGain * (target - alphaP);
  const toTheta = (target: number) => law.holdGain * (target - thetaP);

  // The flight path the attitude leads to once α is back to the 1 g value,
  // over the ground: the law holds the path the FPV shows, so in rising or
  // sinking air the nose goes down or up by the wind's share of the path.
  const windPath = s.gamma - c.path;
  let gammaRef = thetaP - alphaRef - windPath;
  let qCmd: number;
  if (c.alphaOrder !== null) {
    qCmd = toAlpha(c.alphaOrder);
  } else if (c.nzOrder !== null) {
    const n = c.hspG === null ? c.nzOrder : Math.max(c.nzOrder, c.nRef + c.hspG);
    const target = alphaFor(n);
    qCmd = toAlpha(target) - (target - ae.alpha0) * qsTrend;
  } else {
    // C*: the stick's load-factor increment (linear, as the load-factor
    // law) asks for the steady pitch rate g·Δn/V of a pull-up, plus the
    // load-factor error weighted g/V_co, which brings the load factor in
    // faster as speed rises. That term only ever adds to the demand (on a
    // release it would pitch the nose back: the C* dropback), and never
    // beyond the steady pitch rate of full deflection.
    const dnMax = ae.nzMax - c.nRef;
    const dnMin = (ae.nzMin - c.nRef) * c.fwdAuthority;
    let dn = c.stickY >= 0 ? c.stickY * dnMax : -c.stickY * dnMin;
    if (c.hspG !== null) dn = Math.max(dn, c.hspG);
    const err = dn - (nz - c.nRef);
    const lead =
      (g / law.crossoverMs) *
      (dn > 0 ? Math.max(0, err) : dn < 0 ? Math.min(0, err) : 0);
    qCmd = clamp((g * dn) / v + lead, (g * dnMin) / v, (g * dnMax) / v) + alphaRefTrend;
    if (dn === 0 && c.holdPath) {
      // Neutral: hold the path the attitude led to, through the attitude
      // that flies it at 1 g (corrected for pitch and for bank up to 33°).
      // Just released, that is the attitude itself; as the speed decays the
      // nose rises to hold the path (no speed stability), as on the aircraft.
      gammaRef = s.gammaRef;
      qCmd += toTheta(gammaRef + windPath + alphaRef);
    } else if (dn === 0) {
      // Beyond 33° of bank the compensation stops at its 33° value: α goes
      // to it and the path drops unless the pilot pulls. Back within 33°,
      // the path it has then is held.
      qCmd = toAlpha(alphaRef) - (alphaRef - ae.alpha0) * qsTrend;
    }
    if (c.flareNz !== null && c.flareWeight > 0) {
      // The flare law's order, faded in and out against the C* law's.
      const n = c.hspG === null ? c.flareNz : Math.max(c.flareNz, c.nRef + c.hspG);
      const target = alphaFor(n);
      const qFlare = toAlpha(target) - (target - ae.alpha0) * qsTrend;
      qCmd = c.flareWeight * qFlare + (1 - c.flareWeight) * qCmd;
      gammaRef = thetaP - alphaRef - windPath;
    }
  }

  // Pitch-attitude protection: thetaProtGPerDeg of load factor per degree
  // left to θ_max (θ_min), as a pitch rate, so it fades to zero at the
  // limit and reverses beyond. Then α between the α of the load-factor
  // limits (α-max at most). A limit owns the path while it acts.
  const qPerDeg = (g * p.thetaProtGPerDeg) / v;
  const thetaPDeg = thetaP * R2D;
  // In alternate law the load factor's limits stay, the attitude's go.
  const qLimited = clamp(
    c.altLaw
      ? qCmd
      : clamp(qCmd, qPerDeg * (p.thetaMin * R2D - thetaPDeg), qPerDeg * (c.thetaMaxDeg - thetaPDeg)),
    toAlpha(alphaFor(ae.nzMin)),
    toAlpha(alphaFor(ae.nzMax))
  );
  if (qLimited !== qCmd) gammaRef = thetaP - alphaRef - windPath;
  if (c.altLaw) {
    // Past the stall the nose drops at the pitch break's rate, against
    // the law's order; the elevator holds it no deeper than maxExcessDeg.
    const st = p.stall;
    const excessDeg = stallExcessDeg(ae, s.alpha);
    const brk = st && excessDeg > 0 ? st.breakDegS * D2R * Math.min(1, excessDeg / st.breakRampDeg) : 0;
    const deepest = st ? lim.alphaStall + st.maxExcessDeg * D2R : lim.alphaMax;
    const qAlt = Math.min(lag(q0, qLimited - brk, law.tauQ, c.dt), (s.gamma + deepest - theta) / c.dt);
    return { pitchRate: qAlt, theta: theta + qAlt * c.dt, gammaRef };
  }
  // α never beyond α-max in normal law, whatever the lag left over.
  const q = Math.min(
    lag(q0, qLimited, law.tauQ, c.dt),
    (s.gamma + lim.alphaMax - theta) / c.dt
  );
  return { pitchRate: q, theta: theta + q * c.dt, gammaRef };
}

// The stick position moves at a limited rate, so grabbing or releasing it
// never steps the command.
function rateLimitStick(p: AircraftProfile, s: AircraftState, i: Inputs, dt: number) {
  const maxDelta = p.stickRate * dt;
  return {
    stickX: moveToward(s.stickX, clamp(i.stickX, -1, 1), maxDelta),
    stickY: moveToward(s.stickY, clamp(i.stickY, -1, 1), maxDelta),
  };
}

// Thrust lever position: reverse only exists with reversers.
const leverOf = (p: AircraftProfile, i: Inputs) =>
  clamp(i.thrust, p.reverser ? -1 : 0, 1);

export function step(
  p: AircraftProfile,
  s: AircraftState,
  i: Inputs,
  dt: number,
  env: Env = SEA_LEVEL
): AircraftState {
  if (s.crashed) return s;
  return s.onGround ? groundStep(p, s, i, dt, env) : airStep(p, s, i, dt, env);
}

function airStep(
  p: AircraftProfile,
  s: AircraftState,
  i: Inputs,
  dt: number,
  env: Env
): AircraftState {
  const altitude = -s.z;
  const heightFt = (altitude - env.groundElevM) * M_TO_FT;
  // What the systems take as the height: the radio height where the profile
  // models the radio altimeters, else the CG's height.
  const lg = p.landingGear;
  const raFt = lg ? radioHeightOr(p, s, env.groundElevM) : heightFt;
  const { rho, a } = isa(altitude);
  const v = Math.max(s.vTAS, 1);
  const vCASKt = tasToCas(v, altitude) * MS_TO_KT;
  const vEasKt = v * Math.sqrt(rho / PHYS.rho0) * MS_TO_KT;
  const mach = v / a;
  const W = s.mass * PHYS.g;
  const qS = 0.5 * rho * v * v * p.S;
  const vDotKt = s.vDot * MS_TO_KT;
  const lever = leverOf(p, i);

  const sys = systemsStep(p, s, i, dt, {
    onGround: false,
    casKt: vCASKt,
    lever,
    speedbrakeInhibit:
      s.alphaProt || s.thrustLock !== "NONE" || lever > p.leverMct + DETENT,
  });
  const ae = aeroAt(p, sys, mach);
  const cla = ae.cla;
  const lim = aoaLimitsFor(ae);

  const law = p.pitchRateLaw;
  const stickPos = rateLimitStick(p, s, i, dt);
  const stickX = shapeStick(p, stickPos.stickX);
  const stickY = shapeStick(p, stickPos.stickY, law?.stickExpo);
  const thetaDeg = (s.gamma + s.alpha) * R2D;

  // --- High-speed protection (VMO/MMO, anticipating on acceleration) ---
  const overspeedKt = Math.max(
    vCASKt - p.vmoKt,
    ((mach - p.mmo) * vCASKt) / Math.max(mach, 0.1)
  );
  const predictedKt = overspeedKt + p.hspAnticipationS * Math.max(0, vDotKt);
  const hsp = s.hsp ? predictedKt > 0 : predictedKt > p.hspTriggerKt;

  // --- High-AoA protection: latch at α_prot, exit on a deliberate push ---
  // The pitch-rate law measures the push on the stick itself, not on its
  // geared command: the FCOM's "more than 8° forward" is half its travel.
  const exitStick = law ? stickPos.stickY : stickY;
  const altLaw = i.law === "ALTERNATE";
  let alphaProt = !altLaw && (s.alphaProt || s.alpha > lim.alphaProt);
  let protExitTimer = alphaProt && stickY < 0 ? s.protExitTimer + dt : 0;
  if (
    alphaProt &&
    (exitStick < p.protExitStick ||
      (protExitTimer >= p.protExitDelay && s.alpha < lim.alphaMax))
  ) {
    alphaProt = false;
    protExitTimer = 0;
  }

  // --- α-floor: TOGA until α recovers, then locked until the lever moves ---
  let thrustLock = s.thrustLock;
  let thrustLockLever = s.thrustLockLever;
  const floorArmed =
    !altLaw && mach < p.floorMaxMach && raFt > p.floorMinAltFt;
  if (floorArmed && s.alpha > lim.alphaFloor) {
    if (thrustLock !== "A.FLOOR") thrustLockLever = lever;
    thrustLock = "A.FLOOR";
  } else if (thrustLock === "A.FLOOR") {
    thrustLock = "TOGA LK";
  }
  if (
    thrustLock === "TOGA LK" &&
    (p.togaLkClearByAthrOff
      ? i.athrOff === true
      : Math.abs(lever - thrustLockLever) > p.togaLkClearLever)
  ) {
    thrustLock = "NONE";
  }
  const { n1, thrustPct, T } = engines(
    p,
    s,
    {
      lever: thrustLock === "NONE" ? lever : 1,
      idle: idleFor(p, true, sys.confPos),
      flexFrac: sys.flexFrac,
      reverser: sys.reverser,
      athr: thrustLock === "NONE" ? i.athr : undefined,
    },
    v,
    rho,
    dt
  );

  // --- Lateral law: roll-rate demand, spiral stability, soft bank limits ---
  const absPhi = Math.abs(s.phi);
  const nearNoseDownLimit = thetaDeg < p.thetaMin * R2D + 1;
  const phiLimit =
    alphaProt || hsp || nearNoseDownLimit ? p.phiMaxProt : p.phiMaxClean;
  const rollRateMax = alphaProt ? p.rollRateProt : p.rollRateMax;
  let stickRoll = stickX * rollRateMax;
  // No further roll into an active bank limit.
  if (absPhi >= phiLimit && Math.sign(stickRoll) === Math.sign(s.phi)) {
    stickRoll = 0;
  }
  let spiral = 0;
  if (hsp) {
    // High-speed protection rolls back toward wings level.
    spiral = -s.phi * (p.rollBackAt66 / p.phiMaxProt);
  } else if (absPhi > p.phiHold) {
    const over = absPhi - p.phiHold;
    const at66 = 66 * D2R - p.phiHold;
    const rate =
      over <= at66
        ? (over / at66) * p.rollBackAt66
        : p.rollBackAt66 +
          ((over - at66) / (5 * D2R)) * (p.rollBackAt71 - p.rollBackAt66);
    spiral = -Math.sign(s.phi) * rate;
  }
  const overLimit =
    absPhi > phiLimit
      ? -Math.sign(s.phi) *
        p.rollBackOverLimit *
        clamp((absPhi - phiLimit) / (5 * D2R), 0, 1)
      : 0;
  const rollRateCmd = clamp(
    (i.ap ? i.ap.rollRate : stickRoll + spiral) + overLimit,
    -p.rollRateCmdMax,
    p.rollRateCmdMax
  );
  const rollRate = lag(s.rollRate, rollRateCmd, p.rollTau, dt);
  // Turbulence rolls the aircraft on top of the law, which takes out part of
  // it; with the stick neutral the law then holds the new bank, so the pilot
  // levels the wings.
  const rollGust = env.wind ? ROLL_GUST_LEFT * env.wind.p : 0;
  const phi = clamp(s.phi + (rollRate + rollGust) * dt, -p.phiMaxClean, p.phiMaxClean);

  // --- Pitch law ---
  // Neutral stick holds the flight path: 1 g corrected for pitch attitude
  // and for bank up to 33° (beyond that the pilot must pull).
  const pathNz = (bank: number) =>
    Math.cos(s.gamma) / Math.cos(Math.min(Math.abs(bank), p.phiHold));
  const nRef = pathNz(phi);
  const fwdAuthority = hsp
    ? clamp(1 - predictedKt / p.hspFwdFadeKt, 0, 1)
    : 1;
  const pitchNeutralTime = stickY === 0 ? s.pitchNeutralTime + dt : 0;
  // Pitch-attitude protection: nose-up authority fades over the last 5° to
  // θ_max (reduced near VLS) and reverses beyond it; same for nose-down.
  const vlsKt =
    thresholdEas(p, s.mass, ae.clStall) * vlsFactorFor(p, sys, ae) * MS_TO_KT;
  const thetaMaxDeg =
    ae.thetaMax * R2D -
    clamp(
      p.thetaLowSpeedReductionDeg - (vEasKt - (vlsKt + 5)) * 0.25,
      0,
      p.thetaLowSpeedReductionDeg
    );
  // Flare law: below memAltFt in a descent the attitude is memorised and
  // the stick moves the attitude around it; below rampAltFt the reference
  // sinks toward targetDeg, so a neutral stick lowers the nose.
  const fl = p.flare;
  const flare = fl
    ? flareLawStep(fl, s, {
        raFt,
        stickY: fl.stickExpo === undefined ? stickY : shapeStick(p, stickPos.stickY, fl.stickExpo),
        nRef,
        tasKt: v * MS_TO_KT,
        ap: !!i.ap,
        dt,
      })
    : null;
  const flareTheta = flare ? flare.reference : s.flareTheta;
  let gammaRef: number;
  let alpha: number;
  let pitchRate = 0;
  if (law) {
    // The autopilot's load factor replaces the stick's C* demand (the
    // flare law then stays out); the flare law's fades in against it.
    const nzOrder = i.ap ? i.ap.nz : null;
    const pitch = pitchRateLaw(p, law, {
      s,
      ae,
      lim,
      qS,
      W,
      v,
      phi,
      stickY,
      nRef,
      nRefBefore: pathNz(s.phi),
      fwdAuthority,
      hspG: hsp ? Math.min(p.hspMaxG, p.hspGainGPerKt * predictedKt) : null,
      alphaOrder: alphaProt
        ? alphaProtOrder(p, ae, lim, stickY, vDotKt, thetaDeg)
        : null,
      nzOrder,
      flareNz: flare ? flare.nz : null,
      flareWeight: flare ? flare.law.weight : 0,
      holdPath: Math.abs(phi) <= p.phiHold + 0.5 * D2R,
      path: flightPathAngle(s),
      thetaMaxDeg,
      altLaw,
      dt,
    });
    pitchRate = pitch.pitchRate;
    gammaRef = pitch.gammaRef;
    alpha = pitch.theta - s.gamma;
  } else {
    // Load-factor demand around a path-holding reference.
    let nzCmd =
      nRef +
      (stickY >= 0
        ? stickY * (ae.nzMax - nRef)
        : stickY * (nRef - ae.nzMin) * fwdAuthority);
    // Flight-path memory: captured once the pitch stick has been neutral for
    // a moment, restored while bank is within 33° (stands in for the C*
    // integrator). The law works on load factor, so the path it holds is the
    // path over the ground; in still air, the path through the air.
    const pathNow = flightPathAngle(s);
    const pathMemory =
      pitchNeutralTime > p.pathCaptureDelay && !alphaProt && !hsp;
    gammaRef = pathMemory ? s.gammaRef : pathNow;
    if (pathMemory && Math.abs(phi) <= p.phiHold + 0.5 * D2R) {
      nzCmd += (p.pathHoldGain * (gammaRef - pathNow) * v) / PHYS.g;
    }
    if (i.ap) {
      // The autopilot flies the path; the flare law stays out.
      nzCmd = i.ap.nz;
      gammaRef = pathNow;
    } else if (flare && flare.nz !== null) {
      const w = flare.law.weight;
      nzCmd = w * flare.nz + (1 - w) * nzCmd;
      gammaRef = pathNow;
    }
    if (hsp) {
      nzCmd = Math.max(
        nzCmd,
        nRef + Math.min(p.hspMaxG, p.hspGainGPerKt * predictedKt)
      );
    }
    if (alphaProt) {
      nzCmd =
        ((alphaProtOrder(p, ae, lim, stickY, vDotKt, thetaDeg) - ae.alpha0) *
          cla *
          qS) /
        W;
    }

    const nzAttitude = clamp(
      nzCmd,
      nRef - p.thetaProtGPerDeg * (thetaDeg - p.thetaMin * R2D),
      nRef + p.thetaProtGPerDeg * (thetaMaxDeg - thetaDeg)
    );
    if (nzAttitude !== nzCmd) gammaRef = pathNow; // the limit owns the path
    nzCmd = nzAttitude;
    const nz = clamp(nzCmd, ae.nzMin, ae.nzMax);

    // α that delivers nz, never beyond α_max. A feed-forward on the speed
    // trend cancels the response lag so the flight path really is held.
    let targetAlpha =
      ae.alpha0 + Math.min((nz * W) / Math.max(qS, 1), lim.clMax) / cla;
    targetAlpha -= p.tauPitch * 2 * (targetAlpha - ae.alpha0) * (s.vDot / v);
    targetAlpha = Math.min(targetAlpha, lim.alphaMax);
    alpha = lag(s.alpha, targetAlpha, p.tauPitch, dt);
  }

  // --- Forces ---
  const speedBrakes =
    p.speedBrakeCD !== undefined &&
    (s.speedBrakes
      ? overspeedKt > 2 && !alphaProt
      : !alphaProt && (overspeedKt > 10 || (overspeedKt > 5 && vDotKt > 0)));
  const CL = altLaw ? liftCoefficient(p, ae, alpha) : (alpha - ae.alpha0) * cla;
  // Ground effect (profiles with a gear model): more lift at the same α and
  // less induced drag in the last few feet.
  const ge = lg ? groundEffect(lg, altitude - env.groundElevM, cla, ae.k) : null;
  const L = ge ? CL * qS * ge.lift : CL * qS;
  const CD =
    ae.CD0 +
    (ge ? ae.k * CL * CL * ge.inducedDrag : ae.k * CL * CL) +
    (speedBrakes ? p.speedBrakeCD ?? 0 : 0) +
    (altLaw && p.stall ? p.stall.dragPerDeg * stallExcessDeg(ae, alpha) : 0);
  const D = CD * qS;

  // A change of wind: the aircraft's inertia keeps its velocity over the
  // ground, so the change comes off its velocity through the air (a gust
  // on the nose adds airspeed, a headwind dying away near the ground takes
  // it), along the path, across it and sideways. The attitude does not jump,
  // so what the air path turns by goes into α: an updraft raises α and lifts
  // the aircraft until the law takes it back.
  const wind = env.wind;
  let dV = 0;
  let dGamma = 0;
  let dPsi = 0;
  if (wind) {
    const dn = wind.n - s.windN;
    const de = wind.e - s.windE;
    const du = wind.u - s.windU;
    const cg = Math.cos(s.gamma);
    const sg = Math.sin(s.gamma);
    const cp = Math.cos(s.psi);
    const sp = Math.sin(s.psi);
    dV = -(dn * cg * cp + de * cg * sp + du * sg);
    dGamma = (dn * sg * cp + de * sg * sp - du * cg) / v;
    dPsi = (dn * sp - de * cp) / (v * cg);
  }

  const vDot = (T * Math.cos(alpha) - D - W * Math.sin(s.gamma)) / s.mass + dV / dt;
  const gammaDot = (L * Math.cos(phi) - W * Math.cos(s.gamma)) / (s.mass * v);
  // Coordinated turn from the horizontal component of the actual lift.
  const psiDot = (L * Math.sin(phi)) / (s.mass * v * Math.cos(s.gamma));
  // The rudder (RudderSpec): the sideslip the pedals hold, and its side
  // force turning the path toward the nose.
  const rs = p.rudder;
  let beta = rs ? lag(s.beta ?? 0, clamp(i.rudder ?? 0, -1, 1) * rs.maxSideslipDeg * D2R, rs.tauS, dt) : 0;
  const sideTurn = rs ? (rs.sideForceG * PHYS.g * beta * v) / (rs.refKt / MS_TO_KT) ** 2 : 0;

  let vTAS = Math.max(0, s.vTAS + vDot * dt);
  let gamma = clamp(s.gamma + gammaDot * dt + dGamma, -GAMMA_LIMIT, GAMMA_LIMIT);
  let psi = wrap2pi(s.psi + (rs ? psiDot + sideTurn : psiDot) * dt + dPsi);
  // The pitch-rate law integrates the attitude, so α is what the air path
  // leaves of it, a gust's turn included. The load-factor law integrates
  // α, and the gust's turn comes off it.
  const theta = law ? s.gamma + alpha : gamma + (alpha - dGamma);
  const alphaAir = law ? theta - gamma : alpha - dGamma;

  // Low-energy alert: slow, decelerating and without thrust coming. With
  // the FAC's law, below the threshold the flight path angle (over the
  // ground, as the FPV's) and the smoothed deceleration set; inhibited at
  // TOGA and by α-floor (FCOM DSC-22_40).
  const le = p.lowEnergy;
  const leLaw = le?.fcom;
  const leDecelKtS = leLaw ? lag(s.leDecelKtS ?? 0, -vDotKt, leLaw.decelTauS, dt) : 0;
  const leWindow = !le || (sys.confPos >= le.minConf && raFt >= le.raFt[0] && raFt <= le.raFt[1]);
  const lowEnergy = leLaw
    ? thrustLock === "NONE" &&
      lever < 1 - DETENT &&
      leWindow &&
      vEasKt < lowEnergyThresholdKt(leLaw, vlsKt, flightPathAngle(s) * R2D, leDecelKtS)
    : thrustLock === "NONE" &&
      vEasKt < vlsKt &&
      vDotKt < -0.3 &&
      thrustPct < 0.5 &&
      leWindow;

  // NED position integration: the air velocity carried by the wind.
  const wn = wind ? wind.n : 0;
  const we = wind ? wind.e : 0;
  const wu = wind ? wind.u : 0;
  const vN = vTAS * Math.cos(gamma) * Math.cos(psi);
  const vE = vTAS * Math.cos(gamma) * Math.sin(psi);
  const x = s.x + (vN + wn) * dt;
  const y = s.y + (vE + we) * dt;
  let z = s.z - (vTAS * Math.sin(gamma) + wu) * dt;

  // Touchdown: classify the contact, then hand over to the ground model.
  // With a gear model the contact is the main wheels' (or the nose
  // wheel's, flown onto it), and the sink rate is the wheels': the pitch
  // rate of a late flare swings the main wheels, behind the CG, down.
  let onGround = false;
  let crashed = false;
  let gear: GearState | undefined;
  let contact: boolean;
  if (lg) {
    const prevGear = s.gear ?? AIRBORNE_GEAR;
    const hCg = -z - env.groundElevM;
    const mainH = mainWheelHeight(lg, hCg, theta, phi);
    const noseH = noseWheelHeight(lg, hCg, theta, phi);
    const vzUp = vTAS * Math.sin(gamma) + wu;
    contact = mainH <= 0 || noseH <= 0;
    const tailStrike = prevGear.tailStrike || tailHeight(lg, hCg, theta, phi) <= 0;
    gear = { ...AIRBORNE_GEAR, vz: vzUp, tailStrike, sinkFpm: prevGear.sinkFpm };
    if (contact) {
      const q = law ? pitchRate : 0;
      const noseFirst = mainH > 0;
      const sinkMs = noseFirst
        ? -vzUp - q * lg.nose.fwdM * Math.cos(theta)
        : mainWheelSink(lg, vzUp, theta, q);
      const sinkFpm = sinkMs * MS_TO_FPM;
      crashed =
        sinkFpm > p.crashSinkFpm ||
        Math.abs(phi) > p.crashBankDeg * D2R ||
        sys.gearPos < 1;
      gear = {
        strut: Math.max(0, -mainH),
        vz: vzUp,
        load: 0,
        noseDown: noseH <= 0,
        tailStrike,
        sinkFpm,
      };
    }
  } else {
    contact = z >= -env.groundElevM;
    if (contact) {
      z = -env.groundElevM;
      const sinkFpm = -(vTAS * Math.sin(gamma) + wu) * MS_TO_FPM;
      crashed =
        sinkFpm > p.crashSinkFpm ||
        Math.abs(phi) > p.crashBankDeg * D2R ||
        sys.gearPos < 1;
    }
  }
  if (contact) {
    onGround = !crashed;
    gamma = 0;
    if (onGround && rs) {
      // The wheels take the aircraft where its nose points: what crab is
      // left goes into the tyres (the touchdown records it, landing.ts),
      // and it rolls on at its ground speed along the nose.
      psi = wrap2pi(psi + beta);
      beta = 0;
      const along = (vN + wn) * Math.cos(psi) + (vE + we) * Math.sin(psi);
      vTAS = Math.max(0, along) - (wn * Math.cos(psi) + we * Math.sin(psi));
    } else if (onGround && (wn !== 0 || we !== 0)) {
      // No rudder (the profile has none): the aircraft touches down lined
      // up with its track, as after the decrab in the flare, and keeps its
      // ground speed.
      psi = wrap2pi(Math.atan2(vE + we, vN + wn));
      vTAS = Math.hypot(vN + wn, vE + we) - (wn * Math.cos(psi) + we * Math.sin(psi));
    }
  }

  return {
    x,
    y,
    z,
    vTAS,
    gamma,
    psi,
    ...(rs ? { beta } : {}),
    phi,
    theta,
    alpha: alphaAir,
    mass: s.mass,
    thrustCmd: lever,
    n1,
    thrustPct,
    onGround,
    crashed,
    ...stickPos,
    vDot,
    rollRate,
    gammaRef: onGround ? 0 : gammaRef,
    pitchNeutralTime,
    alphaProt: onGround ? false : alphaProt,
    protExitTimer,
    hsp,
    speedBrakes,
    thrustLock: onGround ? "NONE" : thrustLock,
    thrustLockLever,
    lowEnergy,
    ...(leLaw ? { leDecelKtS } : {}),
    flareTheta: onGround ? null : flareTheta,
    windN: wn,
    windE: we,
    windU: wu,
    ...sys,
    // After a bounce the aircraft is still landing (its ground spoilers stay
    // out) until it climbs above 50 ft.
    landed: onGround || (!!lg && s.landed && raFt <= 50),
    ...(law ? { pitchRate } : {}),
    ...(flare ? { flareLaw: onGround ? { ...flare.law, mode: "GROUND", weight: 0 } : flare.law } : {}),
    ...(gear ? { gear } : {}),
  };
}

// Runway roll: wings level, pitch set by the stick (rotation / de-rotation),
// steering on its left and right (profiles with it), rolling friction,
// ground spoilers, reversers and brakes. Lifts off once
// lift exceeds weight. The wheels roll along the heading at the ground
// speed; the aerodynamics see the airspeed, the ground speed less the
// tailwind (the crosswind only side-slips, and is not modelled here).
function groundStep(
  p: AircraftProfile,
  s: AircraftState,
  i: Inputs,
  dt: number,
  env: Env
): AircraftState {
  const elev = env.groundElevM;
  const { rho, a } = isa(elev);
  const v = s.vTAS;
  const cp = Math.cos(s.psi);
  const sp = Math.sin(s.psi);
  const vGround = v + (s.windN * cp + s.windE * sp);
  const vAir = Math.max(0, v); // a tailwind stronger than the ground speed blows from behind
  const lever = leverOf(p, i);
  const sys = systemsStep(p, s, i, dt, {
    onGround: true,
    casKt: tasToCas(vAir, elev) * MS_TO_KT,
    lever,
    speedbrakeInhibit: true,
  });
  const { n1, thrustPct, T } = engines(
    p,
    s,
    {
      lever,
      idle: idleFor(p, false, sys.confPos),
      flexFrac: sys.flexFrac,
      reverser: sys.reverser,
      athr: i.athr,
    },
    vAir,
    rho,
    dt
  );
  const atIdle = lever <= p.idleLeverMax;

  const phi = moveToward(s.phi, 0, p.groundRollLevelRateDeg * D2R * dt);
  const stickPos = rateLimitStick(p, s, i, dt);
  const thetaCmd = clamp(stickPos.stickY, 0, 1) * p.rotationMaxDeg * D2R;
  const lg = p.landingGear;
  const hCg = -s.z - elev; // CG height (gear model)
  let theta: number;
  let tailStrike = false;
  if (lg) {
    // The main wheels are the pivot. The stick raises the nose at the
    // rotation rate; with the stick at neutral after a landing the nose
    // comes down at the de-rotation rate, faster pushed. The nose wheel
    // holds it up, the tail stops it.
    const noseMin = noseDownPitch(lg, hCg);
    const target = stickPos.stickY > 0 ? Math.max(noseMin, thetaCmd) : noseMin;
    const push = clamp(-stickPos.stickY, 0, 1);
    const down =
      s.landed
        ? lg.derotationDegS + push * (lg.derotationMaxDegS - lg.derotationDegS)
        : p.rotationRateDeg;
    const rate = (target > s.theta ? p.rotationRateDeg : down) * D2R;
    theta = Math.max(noseMin, moveToward(s.theta, target, rate * dt));
    const tailMax = tailStrikePitch(lg, hCg);
    if (theta >= tailMax) {
      theta = tailMax;
      tailStrike = true;
    }
  } else {
    theta = Math.max(
      0,
      moveToward(s.theta, thetaCmd, p.rotationRateDeg * D2R * dt)
    );
  }
  const alpha = theta; // flight path is along the runway

  const ae = aeroAt(p, sys, vAir / a);
  const qS = 0.5 * rho * v * v * p.S;
  const CL = (alpha - ae.alpha0) * ae.cla;
  const W = s.mass * PHYS.g;
  const gs = p.groundSpoilers;
  const ge = lg ? groundEffect(lg, hCg, ae.cla, ae.k) : null;
  let L: number;
  let CD: number;
  if (gs) {
    L = CL * qS * (1 - sys.groundSpoilerPos * (1 - gs.liftFactor));
    CD = ae.CD0 + ae.k * CL * CL + sys.groundSpoilerPos * gs.CD0;
    if (ge) {
      L *= ge.lift;
      CD = ae.CD0 + ae.k * CL * CL * ge.inducedDrag + sys.groundSpoilerPos * gs.CD0;
    }
  } else {
    // Simple model: the spoilers dump all lift whenever the levers are idle.
    L = atIdle ? 0 : CL * qS;
    CD = ae.CD0 + ae.k * CL * CL + (atIdle ? p.spoilerCD ?? 0 : 0);
  }
  const D = Math.sign(v) * CD * qS; // against the air's motion past the aircraft
  const Tx = T * Math.cos(alpha);

  // Main gear shock absorbers (gear model): the CG moves up and down on
  // them, in a few sub-steps as the spring stiffens near the end of its
  // stroke. With the nose wheel down, the main gear takes its share of the
  // load and the nose gear the rest; the wheels' normal force is what the
  // struts push.
  let gearOut: GearState | undefined;
  let hNext = hCg;
  let airborne = false;
  let N: number;
  if (lg) {
    const prev = s.gear ?? { ...AIRBORNE_GEAR, strut: lg.strut.staticM, noseDown: true };
    const noseDown = theta <= noseDownPitch(lg, hCg) + 1e-9;
    const free0 = mainFreeHeight(lg, s.theta, s.phi);
    const free1 = mainFreeHeight(lg, theta, phi);
    const freeRate = (free1 - free0) / dt;
    const share = noseDown ? 1 / lg.mainShare : 1;
    const SUB = 4;
    const h = dt / SUB;
    let vz = prev.vz;
    let F = 0;
    for (let k = 1; k <= SUB; k++) {
      const free = free0 + ((free1 - free0) * k) / SUB;
      F = strutForce(lg, free - hNext, freeRate - vz);
      vz += ((L + T * Math.sin(alpha) - W + F * share) / s.mass) * h;
      hNext += vz * h;
    }
    const strut = free1 - hNext;
    // Off the ground: the main struts fully extended and rising, the nose
    // wheel up (a lift-off, or a bounce).
    airborne = strut <= 0 && vz > 0 && !noseDown;
    gearOut = {
      strut: Math.max(0, strut),
      vz,
      load: (F * share) / W,
      noseDown,
      tailStrike: prev.tailStrike || tailStrike,
      sinkFpm: prev.sinkFpm,
    };
    N = Math.max(0, F * share);
  } else {
    N = Math.max(0, W - L);
  }
  const rolling = p.muRoll * N;

  let brake: number;
  const br = p.brakes;
  if (br) {
    // Pedals command a share of the friction available; the autobrake
    // regulates the total deceleration (MAX: all the friction there is).
    const maxBrake = br.muMax * N;
    brake = clamp(i.wheelBrakes ? i.wheelBrakes.share : i.brakes ?? 0, 0, 1) * maxBrake;
    if (sys.autobrakeActive && !i.wheelBrakes) {
      const target =
        sys.autobrake === "LO"
          ? br.autobrakeDecel.LO
          : sys.autobrake === "MED"
            ? br.autobrakeDecel.MED
            : Infinity;
      const needed = target * s.mass + Tx - D - rolling;
      brake = Math.max(brake, clamp(needed, 0, maxBrake));
    }
  } else {
    brake = atIdle && vGround > 0.5 ? (p.brakeDecel ?? 0) * s.mass : 0;
  }
  const vDot = (Tx - D - rolling - brake) / s.mass;
  const vGroundNext = Math.max(0, vGround + vDot * dt);
  const wn = env.wind ? env.wind.n : 0;
  const we = env.wind ? env.wind.e : 0;
  const vTAS = vGroundNext - (wn * cp + we * sp);

  // Steering (profiles with it): the stick's left and right turn the
  // aircraft at a rate the nose wheel's angle or, faster, the side force
  // allows (SteeringSpec), and so do the rudder pedals (profiles with a
  // rudder: the rudder at speed, the nose wheel slower). Right turns right.
  let psi = s.psi;
  const st = p.steering;
  if (st && lg && vGroundNext > 0) {
    const wheelbase = lg.nose.fwdM + lg.main.aftM;
    const rate = Math.min(
      (vGroundNext * Math.tan(st.maxDeg * D2R)) / wheelbase,
      (st.latAccelG * PHYS.g) / vGroundNext
    );
    const wb = i.wheelBrakes;
    const steer = wb?.nwsOff
      ? // No nose wheel: the rudder's own yaw, full at RUDDER_STEER_MS and
        // fading below it (none at a standstill).
        clamp(i.rudder ?? 0, -1, 1) * Math.min(1, vGroundNext / RUDDER_STEER_MS)
      : p.rudder
        ? clamp(stickPos.stickX + (i.rudder ?? 0), -1, 1)
        : stickPos.stickX;
    psi = wrap2pi(s.psi + (steer * rate + (wb ? wb.yawRate : 0)) * dt);
  }

  const x = s.x + vGroundNext * Math.cos(psi) * dt;
  const y = s.y + vGroundNext * Math.sin(psi) * dt;
  const onGround = lg ? !airborne : L <= W;
  // Leaving the ground on the gear model: the path through the air the
  // struts' last push gives.
  const windUp = env.wind ? env.wind.u : 0;
  const gamma =
    lg && airborne && gearOut ? Math.atan2(gearOut.vz - windUp, Math.max(vTAS, 1)) : 0;

  return {
    ...s,
    x,
    y,
    z: lg ? -(elev + hNext) : -elev,
    psi,
    ...(p.rudder ? { beta: 0 } : {}),
    vTAS,
    gamma,
    phi,
    theta,
    alpha: alpha - gamma,
    thrustCmd: lever,
    n1,
    thrustPct,
    onGround,
    ...stickPos,
    vDot,
    rollRate: 0,
    gammaRef: 0,
    pitchNeutralTime: 0,
    alphaProt: false,
    protExitTimer: 0,
    hsp: false,
    speedBrakes: false,
    thrustLock: "NONE",
    lowEnergy: false,
    flareTheta: null,
    windN: wn,
    windE: we,
    windU: env.wind ? env.wind.u : 0,
    ...sys,
    // A bounce is still part of the landing (gear model).
    landed: lg ? s.landed : onGround && s.landed,
    // The rotation's pitch rate carries into the pitch-rate law at lift-off.
    ...(p.pitchRateLaw ? { pitchRate: (theta - s.theta) / dt } : {}),
    ...(p.flare ? { flareLaw: { ...(s.flareLaw ?? initialFlareLaw(theta, "GROUND")), mode: "GROUND", weight: 0, thetaFilt: theta, refDeg: theta * R2D, cmdDeg: theta * R2D } } : {}),
    ...(gearOut ? { gear: gearOut } : {}),
  };
}

// Level on the localizer below the glideslope, as on a real ILS intercept,
// trimmed at the initial speed.
export function initialState(p: AircraftProfile): AircraftState {
  return trimState(p, {
    altFt: p.initAltFt,
    casKt: p.initCasKt,
    mass: p.initMass,
  }).state;
}

export type TrimRequest = {
  altFt: number; // above mean sea level
  casKt: number;
  gammaDeg?: number;
  mass?: number;
  headingDeg?: number;
  conf?: ConfId; // default clean
  gearDown?: boolean; // default up (profiles with a gear system)
};

// Systems set for a configuration, everything else stowed.
function systemsFor(p: AircraftProfile, conf: ConfId, gearDown: boolean): Systems {
  const index = confIndex(p, conf);
  if (index < 0) throw new Error(`${p.name} has no CONF ${conf}`);
  return {
    ...SYSTEMS_DEFAULT,
    flapsLever: index === 0 ? 0 : flapsLeverFor(conf),
    confTarget: index,
    confPos: index,
    gearDown: p.gear ? gearDown : true,
    gearPos: !p.gear || gearDown ? 1 : 0,
  };
}

// Steady, wings-level state on the given flight path: lift balances the
// weight component and thrust balances drag plus the weight component along
// the path. Returns the state and the thrust lever position that holds it.
export function trimState(p: AircraftProfile, r: TrimRequest): {
  state: AircraftState;
  lever: number;
} {
  const mass = r.mass ?? p.initMass;
  const gamma = (r.gammaDeg ?? 0) * D2R;
  const altM = r.altFt * FT_TO_M;
  const { rho, a } = isa(altM);
  const vTAS = casToTas(r.casKt / MS_TO_KT, altM);
  const sys = systemsFor(p, r.conf ?? "0", r.gearDown ?? false);
  const ae = aeroAt(p, sys, vTAS / a);
  const qS = 0.5 * rho * vTAS * vTAS * p.S;
  const W = mass * PHYS.g;
  const CL = (W * Math.cos(gamma)) / qS;
  const alpha = ae.alpha0 + CL / ae.cla;
  const D = (ae.CD0 + ae.k * CL * CL) * qS;
  const T = Math.max(0, (D + W * Math.sin(gamma)) / Math.cos(alpha));
  const ratings = thrustRatings(p, vTAS, rho);
  const lever = clamp(leverForThrust(p, T, ratings), 0, 1);
  const n1 = n1ForFraction(p, T / ratings.toga, idleFor(p, true, sys.confPos));
  return {
    state: {
      x: 0,
      y: 0,
      z: -altM,
      vTAS,
      gamma,
      psi: (r.headingDeg ?? p.initHeadingDeg) * D2R,
      phi: 0,
      theta: gamma + alpha,
      alpha,
      mass,
      thrustCmd: lever,
      n1,
      thrustPct: thrustFraction(p, n1),
      onGround: false,
      crashed: false,
      stickX: 0,
      stickY: 0,
      vDot: 0,
      rollRate: 0,
      gammaRef: gamma,
      pitchNeutralTime: p.pathCaptureDelay + 1,
      alphaProt: false,
      protExitTimer: 0,
      hsp: false,
      speedBrakes: false,
      thrustLock: "NONE",
      thrustLockLever: lever,
      lowEnergy: false,
      flareTheta: null,
      windN: 0,
      windE: 0,
      windU: 0,
      ...sys,
      landed: false,
      ...(p.pitchRateLaw ? { pitchRate: 0 } : {}),
      ...(p.flare ? { flareLaw: initialFlareLaw(gamma + alpha, "FLIGHT") } : {}),
      ...(p.landingGear ? { gear: { ...AIRBORNE_GEAR, vz: vTAS * Math.sin(gamma) } } : {}),
    },
    lever,
  };
}

export type GroundRequest = {
  mass?: number;
  headingDeg?: number;
  elevM?: number; // runway elevation
  conf?: ConfId; // default clean
  spoilersArmed?: boolean;
  autobrake?: AutobrakeMode;
  flexFrac?: number;
};

// Stopped on the runway, engines at idle: ready for take-off.
export function groundState(p: AircraftProfile, r: GroundRequest = {}): AircraftState {
  const sys = systemsFor(p, r.conf ?? "0", true);
  const autobrake = p.brakes ? r.autobrake ?? "OFF" : "OFF";
  // On the gear model the CG rests on the shock absorbers, the nose wheel
  // down.
  const lg = p.landingGear;
  const hCg = lg ? staticCgHeight(lg) : 0;
  const theta = lg ? noseDownPitch(lg, hCg) : 0;
  return {
    x: 0,
    y: 0,
    z: -((r.elevM ?? 0) + hCg),
    vTAS: 0,
    gamma: 0,
    psi: (r.headingDeg ?? p.initHeadingDeg) * D2R,
    phi: 0,
    theta,
    alpha: theta,
    mass: r.mass ?? p.initMass,
    thrustCmd: 0,
    n1: p.n1Idle,
    thrustPct: thrustFraction(p, p.n1Idle),
    onGround: true,
    crashed: false,
    stickX: 0,
    stickY: 0,
    vDot: 0,
    rollRate: 0,
    gammaRef: 0,
    pitchNeutralTime: 0,
    alphaProt: false,
    protExitTimer: 0,
    hsp: false,
    speedBrakes: false,
    thrustLock: "NONE",
    thrustLockLever: 0,
    lowEnergy: false,
    flareTheta: null,
    windN: 0,
    windE: 0,
    windU: 0,
    ...sys,
    takeoffConf: !!p.highLift,
    spoilersArmed: !!p.groundSpoilers && (r.spoilersArmed ?? false),
    autobrake,
    autobrakeSel: autobrake,
    flexFrac: r.flexFrac ?? 0,
    landed: false,
    ...(p.pitchRateLaw ? { pitchRate: 0 } : {}),
    ...(p.flare ? { flareLaw: initialFlareLaw(theta, "GROUND") } : {}),
    ...(lg
      ? {
          gear: {
            ...AIRBORNE_GEAR,
            strut: lg.strut.staticM,
            load: lg.mainShare,
            noseDown: true,
          },
        }
      : {}),
  };
}
