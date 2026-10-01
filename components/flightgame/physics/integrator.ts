import { casToTas, isa, tasToCas } from "./atmosphere";
import { defaultILS } from "./ils";
import {
  AircraftState,
  C,
  D2R,
  FT_TO_M,
  M_TO_FT,
  MS_TO_FPM,
  MS_TO_KT,
  R2D,
} from "./state";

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

// Dead band with the output rescaled so it starts from zero at the edge.
function shapeStick(v: number): number {
  const a = Math.abs(clamp(v, -1, 1));
  if (a < C.stickDeadband) return 0;
  return (Math.sign(v) * (a - C.stickDeadband)) / (1 - C.stickDeadband);
}

// Angle-of-attack thresholds. They are defined as CL fractions so the
// matching speeds follow weight and load factor as on the real aircraft.
export function aoaLimits() {
  const clMax = C.CLmax * C.clAlphaMaxFrac;
  const clFloor = clMax * C.clFloorFrac;
  const clProt = clMax * C.clProtFrac;
  const toAlpha = (cl: number) => C.alpha0 + cl / C.CLalpha;
  return {
    clStall: C.CLmax,
    clMax,
    clFloor,
    clProt,
    alphaStall: toAlpha(C.CLmax),
    alphaMax: toAlpha(clMax),
    alphaFloor: toAlpha(clFloor),
    alphaProt: toAlpha(clProt),
  };
}

// 1 g speeds (EAS, m/s) at which the aircraft would sit at each threshold.
function thresholdEas(mass: number, cl: number) {
  return Math.sqrt((2 * mass * C.g) / (C.rho0 * C.S * cl));
}

export function step(
  s: AircraftState,
  i: Inputs,
  dt: number
): AircraftState {
  if (s.crashed) return s;
  return s.onGround ? groundStep(s, i, dt) : airStep(s, i, dt);
}

// Thrust: first-order lag, density lapse.
function engines(s: AircraftState, lever: number, rho: number, dt: number) {
  const thrustPct = lag(s.thrustPct, clamp(lever, 0, 1), C.tauThrust, dt);
  const T = thrustPct * C.TmaxSL * (rho / C.rho0);
  return { thrustPct, T };
}

function airStep(s: AircraftState, i: Inputs, dt: number): AircraftState {
  const altitude = -s.z;
  const { rho, a } = isa(altitude);
  const v = Math.max(s.vTAS, 1);
  const vCASKt = tasToCas(s.vTAS, rho) * MS_TO_KT;
  const vEasKt = v * Math.sqrt(rho / C.rho0) * MS_TO_KT;
  const mach = v / a;
  const W = s.mass * C.g;
  const qS = 0.5 * rho * v * v * C.S;
  const vDotKt = s.vDot * MS_TO_KT;
  const lim = aoaLimits();

  const stickX = shapeStick(i.stickX);
  const stickY = shapeStick(i.stickY);
  const lever = clamp(i.thrust, 0, 1);
  const thetaDeg = (s.gamma + s.alpha) * R2D;

  // --- High-speed protection (VMO/MMO, anticipating on acceleration) ---
  const overspeedKt = Math.max(
    vCASKt - C.vmoKt,
    ((mach - C.mmo) * vCASKt) / Math.max(mach, 0.1)
  );
  const predictedKt = overspeedKt + C.hspAnticipationS * Math.max(0, vDotKt);
  const hsp = s.hsp ? predictedKt > 0 : predictedKt > C.hspTriggerKt;

  // --- High-AoA protection: latch at α_prot, exit on a deliberate push ---
  let alphaProt = s.alphaProt || s.alpha > lim.alphaProt;
  let protExitTimer = alphaProt && stickY < 0 ? s.protExitTimer + dt : 0;
  if (
    alphaProt &&
    (stickY < C.protExitStick ||
      (protExitTimer >= C.protExitDelay && s.alpha < lim.alphaMax))
  ) {
    alphaProt = false;
    protExitTimer = 0;
  }

  // --- α-floor: TOGA until α recovers, then locked until the lever moves ---
  let thrustLock = s.thrustLock;
  let thrustLockLever = s.thrustLockLever;
  const floorArmed =
    mach < C.floorMaxMach && altitude * M_TO_FT > C.floorMinAltFt;
  if (floorArmed && s.alpha > lim.alphaFloor) {
    if (thrustLock !== "A.FLOOR") thrustLockLever = lever;
    thrustLock = "A.FLOOR";
  } else if (thrustLock === "A.FLOOR") {
    thrustLock = "TOGA LK";
  }
  if (
    thrustLock === "TOGA LK" &&
    Math.abs(lever - thrustLockLever) > C.togaLkClearLever
  ) {
    thrustLock = "NONE";
  }
  const { thrustPct, T } = engines(
    s,
    thrustLock === "NONE" ? lever : 1,
    rho,
    dt
  );

  // --- Lateral law: roll-rate demand, spiral stability, soft bank limits ---
  const absPhi = Math.abs(s.phi);
  const nearNoseDownLimit = thetaDeg < C.thetaMin * R2D + 1;
  const phiLimit =
    alphaProt || hsp || nearNoseDownLimit ? C.phiMaxProt : C.phiMaxClean;
  const rollRateMax = alphaProt ? C.rollRateProt : C.rollRateMax;
  let stickRoll = stickX * rollRateMax;
  // No further roll into an active bank limit.
  if (absPhi >= phiLimit && Math.sign(stickRoll) === Math.sign(s.phi)) {
    stickRoll = 0;
  }
  let spiral = 0;
  if (hsp) {
    // High-speed protection rolls back toward wings level.
    spiral = -s.phi * (C.rollBackAt66 / C.phiMaxProt);
  } else if (absPhi > C.phiHold) {
    const over = absPhi - C.phiHold;
    const at66 = 66 * D2R - C.phiHold;
    const rate =
      over <= at66
        ? (over / at66) * C.rollBackAt66
        : C.rollBackAt66 +
          ((over - at66) / (5 * D2R)) * (C.rollBackAt71 - C.rollBackAt66);
    spiral = -Math.sign(s.phi) * rate;
  }
  const overLimit =
    absPhi > phiLimit
      ? -Math.sign(s.phi) *
        C.rollBackOverLimit *
        clamp((absPhi - phiLimit) / (5 * D2R), 0, 1)
      : 0;
  const rollRateCmd = clamp(
    stickRoll + spiral + overLimit,
    -C.rollRateCmdMax,
    C.rollRateCmdMax
  );
  const rollRate = lag(s.rollRate, rollRateCmd, C.rollTau, dt);
  const phi = clamp(s.phi + rollRate * dt, -C.phiMaxClean, C.phiMaxClean);

  // --- Pitch law: load-factor demand around a path-holding reference ---
  // Neutral stick holds the flight path: 1 g corrected for pitch attitude
  // and for bank up to 33° (beyond that the pilot must pull).
  const nRef =
    Math.cos(s.gamma) / Math.cos(Math.min(Math.abs(phi), C.phiHold));
  const fwdAuthority = hsp
    ? clamp(1 - predictedKt / C.hspFwdFadeKt, 0, 1)
    : 1;
  let nzCmd =
    nRef +
    (stickY >= 0
      ? stickY * (C.nzMax - nRef)
      : stickY * (nRef - C.nzMin) * fwdAuthority);
  // Flight-path memory: captured once the pitch stick has been neutral for
  // a moment, restored while bank is within 33° (stands in for the C*
  // integrator).
  const pitchNeutralTime = stickY === 0 ? s.pitchNeutralTime + dt : 0;
  const pathMemory =
    pitchNeutralTime > C.pathCaptureDelay && !alphaProt && !hsp;
  let gammaRef = pathMemory ? s.gammaRef : s.gamma;
  if (pathMemory && Math.abs(phi) <= C.phiHold + 0.5 * D2R) {
    nzCmd += (C.pathHoldGain * (gammaRef - s.gamma) * v) / C.g;
  }
  if (hsp) {
    nzCmd = Math.max(
      nzCmd,
      nRef + Math.min(C.hspMaxG, C.hspGainGPerKt * predictedKt)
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
          : stickY * (lim.alphaProt - C.alpha0)) +
        C.alphaProtSpeedDampDegPerKts * vDotKt * D2R -
        Math.max(0, thetaDeg - C.alphaProtPitchWashoutDeg) * D2R
    );
    nzCmd = ((alphaCmd - C.alpha0) * C.CLalpha * qS) / W;
  }

  // Pitch-attitude protection: nose-up authority fades over the last 5° to
  // θ_max (reduced near VLS) and reverses beyond it; same for nose-down.
  const vlsKt = thresholdEas(s.mass, C.CLmax) * C.vlsFactor * MS_TO_KT;
  const thetaMaxDeg =
    C.thetaMax * R2D -
    clamp(
      C.thetaLowSpeedReductionDeg - (vEasKt - (vlsKt + 5)) * 0.25,
      0,
      C.thetaLowSpeedReductionDeg
    );
  const nzAttitude = clamp(
    nzCmd,
    nRef - C.thetaProtGPerDeg * (thetaDeg - C.thetaMin * R2D),
    nRef + C.thetaProtGPerDeg * (thetaMaxDeg - thetaDeg)
  );
  if (nzAttitude !== nzCmd) gammaRef = s.gamma; // the limit owns the path
  nzCmd = nzAttitude;
  const nz = clamp(nzCmd, C.nzMin, C.nzMax);

  // α that delivers nz, never beyond α_max. A feed-forward on the speed
  // trend cancels the response lag so the flight path really is held.
  let targetAlpha = C.alpha0 + Math.min(nz * W / Math.max(qS, 1), lim.clMax) / C.CLalpha;
  targetAlpha -= C.tauPitch * 2 * (targetAlpha - C.alpha0) * (s.vDot / v);
  targetAlpha = Math.min(targetAlpha, lim.alphaMax);
  const alpha = lag(s.alpha, targetAlpha, C.tauPitch, dt);

  // --- Forces ---
  const speedBrakes = s.speedBrakes
    ? overspeedKt > 2 && !alphaProt
    : !alphaProt && (overspeedKt > 10 || (overspeedKt > 5 && vDotKt > 0));
  const CL = (alpha - C.alpha0) * C.CLalpha;
  const L = CL * qS;
  const CD = C.CD0 + C.k * CL * CL + (speedBrakes ? C.speedBrakeCD : 0);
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
      sinkFpm > C.crashSinkFpm || Math.abs(phi) > C.crashBankDeg * D2R;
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
    thrustPct,
    onGround,
    crashed,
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
function groundStep(s: AircraftState, i: Inputs, dt: number): AircraftState {
  const { rho } = isa(0);
  const lever = clamp(i.thrust, 0, 1);
  const { thrustPct, T } = engines(s, lever, rho, dt);
  const atIdle = lever <= C.idleLeverMax;

  const phi = moveToward(s.phi, 0, C.groundRollLevelRateDeg * D2R * dt);
  const thetaCmd = clamp(i.stickY, 0, 1) * C.rotationMaxDeg * D2R;
  const theta = Math.max(
    0,
    moveToward(s.theta, thetaCmd, C.rotationRateDeg * D2R * dt)
  );
  const alpha = theta; // flight path is along the runway

  const v = s.vTAS;
  const qS = 0.5 * rho * v * v * C.S;
  const CL = (alpha - C.alpha0) * C.CLalpha;
  const spoilers = atIdle;
  const L = spoilers ? 0 : CL * qS;
  const D = (C.CD0 + C.k * CL * CL + (spoilers ? C.spoilerCD : 0)) * qS;
  const W = s.mass * C.g;
  const N = Math.max(0, W - L);
  const brake = atIdle && v > 0.5 ? C.brakeDecel * s.mass : 0;
  const vDot = (T * Math.cos(alpha) - D - C.muRoll * N - brake) / s.mass;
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
    thrustPct,
    onGround: L <= W,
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

// On the localizer and glideslope at the start point, trimmed for the
// approach descent.
export function initialState(): AircraftState {
  const ils = defaultILS;
  const distM = Math.hypot(ils.thresholdX_m, ils.thresholdY_m);
  const altM =
    ils.thresholdElevation_m +
    ils.tch_m +
    Math.tan(ils.glidePathDeg * D2R) * distM;
  return trimState({
    altFt: altM * M_TO_FT,
    casKt: C.initCasKt,
    gammaDeg: -ils.glidePathDeg,
    mass: C.initMass,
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
export function trimState(r: TrimRequest): {
  state: AircraftState;
  lever: number;
} {
  const mass = r.mass ?? C.initMass;
  const gamma = (r.gammaDeg ?? 0) * D2R;
  const altM = r.altFt * FT_TO_M;
  const { rho } = isa(altM);
  const vTAS = casToTas(r.casKt / MS_TO_KT, rho);
  const qS = 0.5 * rho * vTAS * vTAS * C.S;
  const W = mass * C.g;
  const CL = (W * Math.cos(gamma)) / qS;
  const alpha = C.alpha0 + CL / C.CLalpha;
  const D = (C.CD0 + C.k * CL * CL) * qS;
  const T = (D + W * Math.sin(gamma)) / Math.cos(alpha);
  const lever = clamp(T / (C.TmaxSL * (rho / C.rho0)), 0, 1);
  return {
    state: {
      x: 0,
      y: 0,
      z: -altM,
      vTAS,
      gamma,
      psi: C.initHeadingDeg * D2R,
      phi: 0,
      theta: gamma + alpha,
      alpha,
      mass,
      thrustCmd: lever,
      thrustPct: lever,
      onGround: false,
      crashed: false,
      vDot: 0,
      rollRate: 0,
      gammaRef: gamma,
      pitchNeutralTime: C.pathCaptureDelay + 1,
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
export function isStalled(s: AircraftState): boolean {
  return !s.onGround && s.alpha >= aoaLimits().alphaStall;
}

// Characteristic speeds for the speed tape, in CAS knots at the current
// weight and altitude (1 g).
export function speedTapeSpeeds(s: AircraftState) {
  const { rho } = isa(-s.z);
  const lim = aoaLimits();
  const toCasKt = (easMs: number) =>
    tasToCas(easMs / Math.sqrt(rho / C.rho0), rho) * MS_TO_KT;
  const vs1g = thresholdEas(s.mass, lim.clStall);
  return {
    vlsKt: toCasKt(vs1g * C.vlsFactor),
    vAlphaProtKt: toCasKt(thresholdEas(s.mass, lim.clProt)),
    vAlphaMaxKt: toCasKt(thresholdEas(s.mass, lim.clMax)),
    vmaxKt: C.vmoKt,
  };
}
