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
import type { AircraftProfile, AutobrakeMode, ConfId } from "./profile";
import type { AircraftState } from "./state";
import { SYSTEMS_DEFAULT, systemsStep, type Systems } from "./systems";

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
  brakes?: number; // 0..1, both pedals
  flexFrac?: number; // FLX thrust / TOGA from the FLEX TEMP (set on the ground)
  // Autoflight orders (sim/autoflight). With the autopilot engaged, its load
  // factor and roll-rate demands replace the sidestick's; the protections
  // still apply. With the autothrust active, its thrust demand (fraction of
  // TOGA) replaces the lever's, which still sets the maximum.
  ap?: { nz: number; rollRate: number };
  athr?: number;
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

// Numeric guard only; the pitch-attitude protection keeps γ far inside it.
const GAMMA_LIMIT = 60 * D2R;

// What the lateral law's roll-rate feedback leaves of a rolling gust
// (estimate).
const ROLL_GUST_LEFT = 0.5;

// Dead band (output rescaled to start from zero at its edge), then the
// non-linear gearing: fine control near neutral, full authority at the stop.
function shapeStick(p: AircraftProfile, v: number): number {
  const a = Math.abs(clamp(v, -1, 1));
  if (a < p.stickDeadband) return 0;
  const x = (Math.sign(v) * (a - p.stickDeadband)) / (1 - p.stickDeadband);
  return (1 - p.stickExpo) * x + p.stickExpo * x * x * x;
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

  const stickPos = rateLimitStick(p, s, i, dt);
  const stickX = shapeStick(p, stickPos.stickX);
  const stickY = shapeStick(p, stickPos.stickY);
  const thetaDeg = (s.gamma + s.alpha) * R2D;

  // --- High-speed protection (VMO/MMO, anticipating on acceleration) ---
  const overspeedKt = Math.max(
    vCASKt - p.vmoKt,
    ((mach - p.mmo) * vCASKt) / Math.max(mach, 0.1)
  );
  const predictedKt = overspeedKt + p.hspAnticipationS * Math.max(0, vDotKt);
  const hsp = s.hsp ? predictedKt > 0 : predictedKt > p.hspTriggerKt;

  // --- High-AoA protection: latch at α_prot, exit on a deliberate push ---
  let alphaProt = s.alphaProt || s.alpha > lim.alphaProt;
  let protExitTimer = alphaProt && stickY < 0 ? s.protExitTimer + dt : 0;
  if (
    alphaProt &&
    (stickY < p.protExitStick ||
      (protExitTimer >= p.protExitDelay && s.alpha < lim.alphaMax))
  ) {
    alphaProt = false;
    protExitTimer = 0;
  }

  // --- α-floor: TOGA until α recovers, then locked until the lever moves ---
  let thrustLock = s.thrustLock;
  let thrustLockLever = s.thrustLockLever;
  const floorArmed =
    mach < p.floorMaxMach && heightFt > p.floorMinAltFt;
  if (floorArmed && s.alpha > lim.alphaFloor) {
    if (thrustLock !== "A.FLOOR") thrustLockLever = lever;
    thrustLock = "A.FLOOR";
  } else if (thrustLock === "A.FLOOR") {
    thrustLock = "TOGA LK";
  }
  if (
    thrustLock === "TOGA LK" &&
    Math.abs(lever - thrustLockLever) > p.togaLkClearLever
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

  // --- Pitch law: load-factor demand around a path-holding reference ---
  // Neutral stick holds the flight path: 1 g corrected for pitch attitude
  // and for bank up to 33° (beyond that the pilot must pull).
  const nRef =
    Math.cos(s.gamma) / Math.cos(Math.min(Math.abs(phi), p.phiHold));
  const fwdAuthority = hsp
    ? clamp(1 - predictedKt / p.hspFwdFadeKt, 0, 1)
    : 1;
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
  const pitchNeutralTime = stickY === 0 ? s.pitchNeutralTime + dt : 0;
  const pathMemory =
    pitchNeutralTime > p.pathCaptureDelay && !alphaProt && !hsp;
  let gammaRef = pathMemory ? s.gammaRef : pathNow;
  if (pathMemory && Math.abs(phi) <= p.phiHold + 0.5 * D2R) {
    nzCmd += (p.pathHoldGain * (gammaRef - pathNow) * v) / PHYS.g;
  }
  // Flare law: below memAltFt in a descent the attitude is memorised and
  // the stick moves the attitude around it; below rampAltFt the reference
  // sinks toward targetDeg, so a neutral stick lowers the nose.
  let flareTheta = s.flareTheta;
  const fl = p.flare;
  if (i.ap) {
    // The autopilot flies the path; the flare law stays out.
    nzCmd = i.ap.nz;
    gammaRef = pathNow;
    flareTheta = null;
  } else if (fl) {
    if (heightFt > fl.memAltFt) flareTheta = null;
    else if (flareTheta === null) {
      if (s.gamma < 0 && !sys.takeoffConf) flareTheta = s.gamma + s.alpha;
    } else if (heightFt <= fl.rampAltFt) {
      flareTheta = moveToward(flareTheta, fl.targetDeg * D2R, fl.rampRateDegS * D2R * dt);
    }
    if (flareTheta !== null) {
      const thetaCmdDeg = (flareTheta + stickY * fl.stickDeg * D2R) * R2D;
      nzCmd = nRef + fl.gainGPerDeg * (thetaCmdDeg - thetaDeg);
      gammaRef = pathNow;
    }
  }
  if (hsp) {
    nzCmd = Math.max(
      nzCmd,
      nRef + Math.min(p.hspMaxG, p.hspGainGPerKt * predictedKt)
    );
  }
  if (alphaProt) {
    // The stick commands α between α_prot (neutral) and α_max (full aft).
    // A speed-trend term lowers α while decelerating (damps the phugoid and
    // anticipates), and a washout lowers it at high pitch attitudes.
    const alphaCmd = Math.min(
      lim.alphaMax,
      lim.alphaProt +
        (stickY >= 0
          ? stickY * (lim.alphaMax - lim.alphaProt)
          : stickY * (lim.alphaProt - ae.alpha0)) +
        p.alphaProtSpeedDampDegPerKts * vDotKt * D2R -
        Math.max(0, thetaDeg - p.alphaProtPitchWashoutDeg) * D2R
    );
    nzCmd = ((alphaCmd - ae.alpha0) * cla * qS) / W;
  }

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
  const alpha = lag(s.alpha, targetAlpha, p.tauPitch, dt);

  // --- Forces ---
  const speedBrakes =
    p.speedBrakeCD !== undefined &&
    (s.speedBrakes
      ? overspeedKt > 2 && !alphaProt
      : !alphaProt && (overspeedKt > 10 || (overspeedKt > 5 && vDotKt > 0)));
  const CL = (alpha - ae.alpha0) * cla;
  const L = CL * qS;
  const CD = ae.CD0 + ae.k * CL * CL + (speedBrakes ? p.speedBrakeCD ?? 0 : 0);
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

  let vTAS = Math.max(0, s.vTAS + vDot * dt);
  let gamma = clamp(s.gamma + gammaDot * dt + dGamma, -GAMMA_LIMIT, GAMMA_LIMIT);
  let psi = wrap2pi(s.psi + psiDot * dt + dPsi);
  const alphaAir = alpha - dGamma;
  const theta = gamma + alphaAir;

  // Low-energy alert: slow, decelerating and without thrust coming.
  const le = p.lowEnergy;
  const lowEnergy =
    thrustLock === "NONE" &&
    vEasKt < vlsKt &&
    vDotKt < -0.3 &&
    thrustPct < 0.5 &&
    (!le ||
      (sys.confPos >= le.minConf && heightFt >= le.raFt[0] && heightFt <= le.raFt[1]));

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
  let onGround = false;
  let crashed = false;
  if (z >= -env.groundElevM) {
    z = -env.groundElevM;
    const sinkFpm = -(vTAS * Math.sin(gamma) + wu) * MS_TO_FPM;
    crashed =
      sinkFpm > p.crashSinkFpm ||
      Math.abs(phi) > p.crashBankDeg * D2R ||
      sys.gearPos < 1;
    onGround = !crashed;
    gamma = 0;
    if (onGround && (wn !== 0 || we !== 0)) {
      // No rudder is modelled: the aircraft touches down lined up with its
      // track, as after the decrab in the flare, and keeps its ground speed.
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
    flareTheta: onGround ? null : flareTheta,
    windN: wn,
    windE: we,
    windU: wu,
    ...sys,
    landed: onGround,
  };
}

// Runway roll: wings level, pitch set by the stick (rotation / de-rotation),
// rolling friction, ground spoilers, reversers and brakes. Lifts off once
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
  const theta = Math.max(
    0,
    moveToward(s.theta, thetaCmd, p.rotationRateDeg * D2R * dt)
  );
  const alpha = theta; // flight path is along the runway

  const ae = aeroAt(p, sys, vAir / a);
  const qS = 0.5 * rho * v * v * p.S;
  const CL = (alpha - ae.alpha0) * ae.cla;
  const W = s.mass * PHYS.g;
  const gs = p.groundSpoilers;
  let L: number;
  let CD: number;
  if (gs) {
    L = CL * qS * (1 - sys.groundSpoilerPos * (1 - gs.liftFactor));
    CD = ae.CD0 + ae.k * CL * CL + sys.groundSpoilerPos * gs.CD0;
  } else {
    // Simple model: the spoilers dump all lift whenever the levers are idle.
    L = atIdle ? 0 : CL * qS;
    CD = ae.CD0 + ae.k * CL * CL + (atIdle ? p.spoilerCD ?? 0 : 0);
  }
  const D = Math.sign(v) * CD * qS; // against the air's motion past the aircraft
  const N = Math.max(0, W - L);
  const rolling = p.muRoll * N;
  const Tx = T * Math.cos(alpha);

  let brake: number;
  const br = p.brakes;
  if (br) {
    // Pedals command a share of the friction available; the autobrake
    // regulates the total deceleration (MAX: all the friction there is).
    const maxBrake = br.muMax * N;
    brake = clamp(i.brakes ?? 0, 0, 1) * maxBrake;
    if (sys.autobrakeActive) {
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

  const x = s.x + vGroundNext * Math.cos(s.psi) * dt;
  const y = s.y + vGroundNext * Math.sin(s.psi) * dt;
  const onGround = L <= W;

  return {
    ...s,
    x,
    y,
    z: -elev,
    vTAS,
    gamma: 0,
    phi,
    theta,
    alpha,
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
    landed: onGround && s.landed,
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
  return {
    x: 0,
    y: 0,
    z: -(r.elevM ?? 0),
    vTAS: 0,
    gamma: 0,
    psi: (r.headingDeg ?? p.initHeadingDeg) * D2R,
    phi: 0,
    theta: 0,
    alpha: 0,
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
  };
}
