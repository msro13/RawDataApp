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

const TWO_PI = Math.PI * 2;
const wrap2pi = (x: number) => ((x % TWO_PI) + TWO_PI) % TWO_PI;

const GAMMA_LIMIT = 60 * D2R;
const STICK_DEADBAND = 0.05;

export function step(
  s: AircraftState,
  i: Inputs,
  dt: number
): AircraftState {
  if (s.crashed) return s;
  return s.onGround ? groundStep(s, i, dt) : airStep(s, i, dt);
}

// Thrust: first-order lag, density lapse.
function engines(s: AircraftState, i: Inputs, rho: number, dt: number) {
  const thrustCmd = clamp(i.thrust, 0, 1);
  const lagAlpha = 1 - Math.exp(-dt / C.tauThrust);
  const thrustPct = s.thrustPct + (thrustCmd - s.thrustPct) * lagAlpha;
  const T = thrustPct * C.TmaxSL * (rho / C.rho0);
  return { thrustCmd, thrustPct, T };
}

function airStep(s: AircraftState, i: Inputs, dt: number): AircraftState {
  const altitude = -s.z;
  const { rho } = isa(altitude);
  const v = Math.max(s.vTAS, 1);
  const vCASKt = tasToCas(s.vTAS, rho) * MS_TO_KT;

  const { thrustCmd, thrustPct, T } = engines(s, i, rho, dt);

  // --- Protection flags (use prior-step α / current vCAS) ---
  const alphaMax = C.CLmax / C.CLalpha + C.alpha0;
  const alphaProt = C.alphaProtFrac * alphaMax;
  const alphaProtActive = s.alpha > alphaProt;
  const overspeed = vCASKt > C.vmoKt;
  const phiLimit =
    alphaProtActive || overspeed ? C.phiMaxProt : C.phiMaxClean;
  const rollRateMax = alphaProtActive ? C.rollRateProt : C.rollRateMax;

  // --- Lateral law: roll-rate demand + neutral-stick spiral logic ---
  const stickX = clamp(i.stickX, -1, 1);
  let rollRateCmd: number;
  if (Math.abs(stickX) < STICK_DEADBAND) {
    if (Math.abs(s.phi) <= C.phiHold) {
      // Neutral spiral stability: hold current bank.
      rollRateCmd = 0;
    } else {
      // Positive spiral stability: roll back toward ±33°.
      const target = Math.sign(s.phi) * C.phiHold;
      rollRateCmd = clamp(
        (target - s.phi) / C.rollBackTau,
        -rollRateMax,
        rollRateMax
      );
    }
  } else {
    rollRateCmd = stickX * rollRateMax;
  }
  let phi = s.phi + rollRateCmd * dt;
  phi = clamp(phi, -phiLimit, phiLimit);

  // Heading via coordinated turn.
  const psiDot = (C.g * Math.tan(phi)) / v;
  const psi = wrap2pi(s.psi + psiDot * dt);

  // --- Longitudinal law: load-factor demand with turn compensation ---
  const stickY = clamp(i.stickY, -1, 1);
  // Turn compensation only inside the 33° envelope (FCOM Normal Law).
  const turnComp =
    Math.abs(phi) <= C.phiHold ? 1 / Math.cos(phi) : 1;
  // Pulling back adds g above turnComp; pushing forward subtracts toward 0 g.
  const nzSpan =
    stickY >= 0 ? C.nzMax - turnComp : turnComp - C.nzMin;
  let nzCmd = turnComp + stickY * nzSpan;

  // High-speed protection: bias nose-up if overspeed.
  if (overspeed) {
    const ramp = clamp(
      (vCASKt - C.vmoKt) / C.vmoBiasRangeKt,
      0,
      1
    );
    nzCmd = Math.max(nzCmd, turnComp + 0.3 * ramp);
  }
  const nz = clamp(nzCmd, C.nzMin, C.nzMax);

  // Required CL at current q, with α-max clamp (= stall protection).
  const qS = 0.5 * rho * v * v * C.S;
  const liftNeeded = nz * s.mass * C.g;
  let targetCL = liftNeeded / Math.max(qS, 1);
  if (targetCL > C.CLmax) targetCL = C.CLmax;

  const targetAlpha = C.alpha0 + targetCL / C.CLalpha;

  // Airbus FBW / pitch inertia simulation: smooth alpha transitions so attitude doesn't snap abruptly
  const tauPitch = 0.5;
  const alphaLagAlpha = 1 - Math.exp(-dt / tauPitch);
  const alpha = s.alpha + (targetAlpha - s.alpha) * alphaLagAlpha;

  // Re-derive CL from the smoothed alpha for exact lift calculation
  const CL = (alpha - C.alpha0) * C.CLalpha;
  const L = CL * qS;

  // Drag polar.
  const CD = C.CD0 + C.k * CL * CL;
  const D = CD * qS;

  // Longitudinal flight-path dynamics.
  const vDot =
    (T * Math.cos(alpha) - D - s.mass * C.g * Math.sin(s.gamma)) / s.mass;
  const gammaDot =
    (L * Math.cos(phi) - s.mass * C.g * Math.cos(s.gamma)) / (s.mass * v);

  const vTAS = Math.max(0, s.vTAS + vDot * dt);
  let gamma = s.gamma + gammaDot * dt;
  gamma = clamp(gamma, -GAMMA_LIMIT, GAMMA_LIMIT);

  // Attitude.
  let theta = gamma + alpha;
  theta = clamp(theta, C.thetaMin, C.thetaMax);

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
    thrustCmd,
    thrustPct,
    onGround,
    crashed,
  };
}

// Runway roll: wings level, pitch set by the stick (rotation / de-rotation),
// friction, and autobrake plus ground spoilers when the levers are at idle.
// Lifts off once lift exceeds weight.
function groundStep(s: AircraftState, i: Inputs, dt: number): AircraftState {
  const { rho } = isa(0);
  const { thrustCmd, thrustPct, T } = engines(s, i, rho, dt);
  const atIdle = thrustCmd <= C.idleLeverMax;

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
    thrustCmd,
    thrustPct,
    onGround: L <= W,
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
    },
    lever,
  };
}

export function isStalled(s: AircraftState): boolean {
  if (s.onGround) return false;
  const { rho } = isa(-s.z);
  const v = Math.max(s.vTAS, 1);
  const qS = 0.5 * rho * v * v * C.S;
  const CL = (s.mass * C.g) / Math.max(qS, 1);
  return CL > C.CLmax;
}
