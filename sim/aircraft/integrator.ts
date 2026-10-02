import { D2R, FT_TO_M, M_TO_FT, MS_TO_FPM, MS_TO_KT, PHYS, R2D } from "../units";
import { casToTas, isa, tasToCas } from "../world/atmosphere";
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";

export type Inputs = {
  stickX: number; // -1..1, right = +roll
  stickY: number; // -1..1, pull-back (+) = nose up (more nz)
  thrust: number; // 0..1
};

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

// Lift-curve slope (per rad), rising with Mach.
export function liftSlope(p: AircraftProfile, mach: number): number {
  const t = clamp(
    (mach - p.CLalphaMachLow) / (p.CLalphaMachHigh - p.CLalphaMachLow),
    0,
    1
  );
  return p.CLalphaLow + t * (p.CLalphaHigh - p.CLalphaLow);
}

// Angle-of-attack thresholds. They are defined as CL fractions so the
// matching speeds follow weight and load factor as on the real aircraft.
export function aoaLimits(p: AircraftProfile, mach: number) {
  const clMax = p.CLmax * p.clAlphaMaxFrac;
  const clFloor = clMax * p.clFloorFrac;
  const clProt = clMax * p.clProtFrac;
  const cla = liftSlope(p, mach);
  const toAlpha = (cl: number) => p.alpha0 + cl / cla;
  return {
    clStall: p.CLmax,
    clMax,
    clFloor,
    clProt,
    alphaStall: toAlpha(p.CLmax),
    alphaMax: toAlpha(clMax),
    alphaFloor: toAlpha(clFloor),
    alphaProt: toAlpha(clProt),
  };
}

// 1 g speeds (EAS, m/s) at which the aircraft would sit at each threshold.
function thresholdEas(p: AircraftProfile, mass: number, cl: number) {
  return Math.sqrt((2 * mass * PHYS.g) / (PHYS.rho0 * p.S * cl));
}

export function step(
  p: AircraftProfile,
  s: AircraftState,
  i: Inputs,
  dt: number
): AircraftState {
  if (s.crashed) return s;
  return s.onGround ? groundStep(p, s, i, dt) : airStep(p, s, i, dt);
}

// Total thrust (N) available at the current speed and altitude for each
// rating: TOGA, FLX/MCT and CL (max climb).
export function thrustRatings(p: AircraftProfile, vTAS: number, rho: number) {
  const vKt = Math.min(vTAS * MS_TO_KT, p.togaLapseVmaxKt);
  const sigmaLapse = Math.pow(rho / PHYS.rho0, p.sigmaExp);
  const toga =
    p.thrustStatic *
    (1 - p.togaLapseA * vKt + p.togaLapseB * vKt * vKt) *
    sigmaLapse;
  const mct = p.mctFrac * toga;
  const clb = Math.min(
    mct,
    Math.max(p.clbFrac * p.thrustStatic * sigmaLapse, p.clbFracOfToga * toga)
  );
  return { toga, mct, clb };
}

type Ratings = ReturnType<typeof thrustRatings>;

// Manual thrust: the lever sets thrust linearly between the detent ratings.
function leverThrust(p: AircraftProfile, lever: number, r: Ratings): number {
  if (lever <= p.leverCl) return (lever / p.leverCl) * r.clb;
  if (lever <= p.leverMct)
    return r.clb + ((lever - p.leverCl) / (p.leverMct - p.leverCl)) * (r.mct - r.clb);
  return r.mct + ((lever - p.leverMct) / (1 - p.leverMct)) * (r.toga - r.mct);
}

function leverForThrust(p: AircraftProfile, T: number, r: Ratings): number {
  if (T <= r.clb) return (T / r.clb) * p.leverCl;
  if (T <= r.mct)
    return p.leverCl + ((T - r.clb) / (r.mct - r.clb)) * (p.leverMct - p.leverCl);
  return p.leverMct + ((T - r.mct) / (r.toga - r.mct)) * (1 - p.leverMct);
}

// Spool state → fraction of TOGA thrust, and back.
const thrustFraction = (p: AircraftProfile, n1: number) =>
  Math.pow(Math.max(0, n1 - 0.2) / 0.8, p.n1Exp);
const n1ForFraction = (p: AircraftProfile, f: number) =>
  Math.max(p.n1Idle, 0.2 + 0.8 * Math.pow(clamp(f, 0, 1), 1 / p.n1Exp));

// Engines: the lever sets a thrust target; N1 spools toward it at a
// rate-limited, N1-dependent rate (slow at low N1, then a surge).
function engines(
  p: AircraftProfile,
  s: AircraftState,
  lever: number,
  vTAS: number,
  rho: number,
  dt: number
) {
  const r = thrustRatings(p, vTAS, rho);
  const target = n1ForFraction(p, leverThrust(p, clamp(lever, 0, 1), r) / r.toga);
  const rate =
    target < s.n1
      ? p.n1DownRate
      : s.n1 < 0.5
        ? p.n1UpRateLow
        : s.n1 < 0.7
          ? p.n1UpRateMid
          : p.n1UpRateHigh;
  const n1 = moveToward(s.n1, target, rate * dt);
  const thrustPct = thrustFraction(p, n1);
  return { n1, thrustPct, T: thrustPct * r.toga };
}

function airStep(p: AircraftProfile, s: AircraftState, i: Inputs, dt: number): AircraftState {
  const altitude = -s.z;
  const { rho, a } = isa(altitude);
  const v = Math.max(s.vTAS, 1);
  const vCASKt = tasToCas(v, altitude) * MS_TO_KT;
  const vEasKt = v * Math.sqrt(rho / PHYS.rho0) * MS_TO_KT;
  const mach = v / a;
  const cla = liftSlope(p, mach);
  const W = s.mass * PHYS.g;
  const qS = 0.5 * rho * v * v * p.S;
  const vDotKt = s.vDot * MS_TO_KT;
  const lim = aoaLimits(p, mach);

  const stickPos = rateLimitStick(p, s, i, dt);
  const stickX = shapeStick(p, stickPos.stickX);
  const stickY = shapeStick(p, stickPos.stickY);
  const lever = clamp(i.thrust, 0, 1);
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
    mach < p.floorMaxMach && altitude * M_TO_FT > p.floorMinAltFt;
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
    thrustLock === "NONE" ? lever : 1,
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
    stickRoll + spiral + overLimit,
    -p.rollRateCmdMax,
    p.rollRateCmdMax
  );
  const rollRate = lag(s.rollRate, rollRateCmd, p.rollTau, dt);
  const phi = clamp(s.phi + rollRate * dt, -p.phiMaxClean, p.phiMaxClean);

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
      ? stickY * (p.nzMax - nRef)
      : stickY * (nRef - p.nzMin) * fwdAuthority);
  // Flight-path memory: captured once the pitch stick has been neutral for
  // a moment, restored while bank is within 33° (stands in for the C*
  // integrator).
  const pitchNeutralTime = stickY === 0 ? s.pitchNeutralTime + dt : 0;
  const pathMemory =
    pitchNeutralTime > p.pathCaptureDelay && !alphaProt && !hsp;
  let gammaRef = pathMemory ? s.gammaRef : s.gamma;
  if (pathMemory && Math.abs(phi) <= p.phiHold + 0.5 * D2R) {
    nzCmd += (p.pathHoldGain * (gammaRef - s.gamma) * v) / PHYS.g;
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
          : stickY * (lim.alphaProt - p.alpha0)) +
        p.alphaProtSpeedDampDegPerKts * vDotKt * D2R -
        Math.max(0, thetaDeg - p.alphaProtPitchWashoutDeg) * D2R
    );
    nzCmd = ((alphaCmd - p.alpha0) * cla * qS) / W;
  }

  // Pitch-attitude protection: nose-up authority fades over the last 5° to
  // θ_max (reduced near VLS) and reverses beyond it; same for nose-down.
  const vlsKt = thresholdEas(p, s.mass, p.CLmax) * p.vlsFactor * MS_TO_KT;
  const thetaMaxDeg =
    p.thetaMax * R2D -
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
  if (nzAttitude !== nzCmd) gammaRef = s.gamma; // the limit owns the path
  nzCmd = nzAttitude;
  const nz = clamp(nzCmd, p.nzMin, p.nzMax);

  // α that delivers nz, never beyond α_max. A feed-forward on the speed
  // trend cancels the response lag so the flight path really is held.
  let targetAlpha =
    p.alpha0 + Math.min((nz * W) / Math.max(qS, 1), lim.clMax) / cla;
  targetAlpha -= p.tauPitch * 2 * (targetAlpha - p.alpha0) * (s.vDot / v);
  targetAlpha = Math.min(targetAlpha, lim.alphaMax);
  const alpha = lag(s.alpha, targetAlpha, p.tauPitch, dt);

  // --- Forces ---
  const speedBrakes = s.speedBrakes
    ? overspeedKt > 2 && !alphaProt
    : !alphaProt && (overspeedKt > 10 || (overspeedKt > 5 && vDotKt > 0));
  const CL = (alpha - p.alpha0) * cla;
  const L = CL * qS;
  const CD = p.CD0 + p.k * CL * CL + (speedBrakes ? p.speedBrakeCD : 0);
  const D = CD * qS;

  const vDot = (T * Math.cos(alpha) - D - W * Math.sin(s.gamma)) / s.mass;
  const gammaDot = (L * Math.cos(phi) - W * Math.cos(s.gamma)) / (s.mass * v);
  // Coordinated turn from the horizontal component of the actual lift.
  const psiDot = (L * Math.sin(phi)) / (s.mass * v * Math.cos(s.gamma));

  const vTAS = Math.max(0, s.vTAS + vDot * dt);
  let gamma = clamp(s.gamma + gammaDot * dt, -GAMMA_LIMIT, GAMMA_LIMIT);
  const psi = wrap2pi(s.psi + psiDot * dt);
  const theta = gamma + alpha;

  // Low-energy alert: slow, decelerating and without thrust coming.
  const lowEnergy =
    thrustLock === "NONE" &&
    vEasKt < vlsKt &&
    vDotKt < -0.3 &&
    thrustPct < 0.5;

  // NED position integration.
  const vN = vTAS * Math.cos(gamma) * Math.cos(psi);
  const vE = vTAS * Math.cos(gamma) * Math.sin(psi);
  const x = s.x + vN * dt;
  const y = s.y + vE * dt;
  let z = s.z - vTAS * Math.sin(gamma) * dt;

  // Touchdown: classify the contact, then hand over to the ground model.
  let onGround = false;
  let crashed = false;
  if (z >= 0) {
    z = 0;
    const sinkFpm = -vTAS * Math.sin(gamma) * MS_TO_FPM;
    crashed =
      sinkFpm > p.crashSinkFpm || Math.abs(phi) > p.crashBankDeg * D2R;
    onGround = !crashed;
    gamma = 0;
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
    alpha,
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
  };
}

// Runway roll: wings level, pitch set by the stick (rotation / de-rotation),
// friction, and autobrake plus ground spoilers when the levers are at idle.
// Lifts off once lift exceeds weight.
function groundStep(p: AircraftProfile, s: AircraftState, i: Inputs, dt: number): AircraftState {
  const { rho, a } = isa(0);
  const lever = clamp(i.thrust, 0, 1);
  const { n1, thrustPct, T } = engines(p, s, lever, s.vTAS, rho, dt);
  const atIdle = lever <= p.idleLeverMax;

  const phi = moveToward(s.phi, 0, p.groundRollLevelRateDeg * D2R * dt);
  const stickPos = rateLimitStick(p, s, i, dt);
  const thetaCmd = clamp(stickPos.stickY, 0, 1) * p.rotationMaxDeg * D2R;
  const theta = Math.max(
    0,
    moveToward(s.theta, thetaCmd, p.rotationRateDeg * D2R * dt)
  );
  const alpha = theta; // flight path is along the runway

  const v = s.vTAS;
  const qS = 0.5 * rho * v * v * p.S;
  const CL = (alpha - p.alpha0) * liftSlope(p, v / a);
  const spoilers = atIdle;
  const L = spoilers ? 0 : CL * qS;
  const D = (p.CD0 + p.k * CL * CL + (spoilers ? p.spoilerCD : 0)) * qS;
  const W = s.mass * PHYS.g;
  const N = Math.max(0, W - L);
  const brake = atIdle && v > 0.5 ? p.brakeDecel * s.mass : 0;
  const vDot = (T * Math.cos(alpha) - D - p.muRoll * N - brake) / s.mass;
  const vTAS = Math.max(0, v + vDot * dt);

  const x = s.x + vTAS * Math.cos(s.psi) * dt;
  const y = s.y + vTAS * Math.sin(s.psi) * dt;

  return {
    ...s,
    x,
    y,
    z: 0,
    vTAS,
    gamma: 0,
    phi,
    theta,
    alpha,
    thrustCmd: lever,
    n1,
    thrustPct,
    onGround: L <= W,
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
  altFt: number;
  casKt: number;
  gammaDeg?: number;
  mass?: number;
};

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
  const qS = 0.5 * rho * vTAS * vTAS * p.S;
  const W = mass * PHYS.g;
  const CL = (W * Math.cos(gamma)) / qS;
  const alpha = p.alpha0 + CL / liftSlope(p, vTAS / a);
  const D = (p.CD0 + p.k * CL * CL) * qS;
  const T = Math.max(0, (D + W * Math.sin(gamma)) / Math.cos(alpha));
  const ratings = thrustRatings(p, vTAS, rho);
  const lever = clamp(leverForThrust(p, T, ratings), 0, 1);
  const n1 = n1ForFraction(p, T / ratings.toga);
  return {
    state: {
      x: 0,
      y: 0,
      z: -altM,
      vTAS,
      gamma,
      psi: p.initHeadingDeg * D2R,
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
    },
    lever,
  };
}

// Aerodynamic stall: only reachable outside normal law, since α is limited
// to α_max below the stall.
export function isStalled(p: AircraftProfile, s: AircraftState): boolean {
  return (
    !s.onGround &&
    s.alpha >= aoaLimits(p, s.vTAS / isa(-s.z).a).alphaStall
  );
}

// Characteristic speeds for the speed tape, in CAS knots. VLS is the 1 g
// value for the weight; the α-prot and α-max speeds come from the current α
// (V·√(CL_now / CL_threshold), A320-derived), so they move with load factor.
export function speedTapeSpeeds(p: AircraftProfile, s: AircraftState) {
  const alt = -s.z;
  const { rho, a } = isa(alt);
  const lim = aoaLimits(p, s.vTAS / a);
  const toCasKt = (easMs: number) =>
    tasToCas(easMs / Math.sqrt(rho / PHYS.rho0), alt) * MS_TO_KT;
  const casKt = tasToCas(s.vTAS, alt) * MS_TO_KT;
  const clNow = (s.alpha - p.alpha0) * liftSlope(p, s.vTAS / a);
  const at = (cl: number) =>
    clNow > 0.05
      ? casKt * Math.sqrt(clNow / cl)
      : toCasKt(thresholdEas(p, s.mass, cl));
  return {
    vlsKt: toCasKt(thresholdEas(p, s.mass, lim.clStall) * p.vlsFactor),
    vAlphaProtKt: at(lim.clProt),
    vAlphaMaxKt: at(lim.clMax),
    vmaxKt: p.vmoKt,
  };
}
