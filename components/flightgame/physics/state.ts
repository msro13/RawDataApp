export type AircraftState = {
  // Position (NED frame, metres). z is positive down, so altitude = -z.
  x: number;
  y: number;
  z: number;
  // Kinematics
  vTAS: number; // true airspeed, m/s
  gamma: number; // flight-path angle, rad
  psi: number; // heading, rad (0 = north, π/2 = east)
  phi: number; // bank, rad
  theta: number; // pitch, rad
  alpha: number; // angle of attack, rad
  // Mass + thrust
  mass: number; // kg
  thrustCmd: number; // 0..1, thrust lever position
  n1: number; // 0..1, engine spool (N1-like) state
  thrustPct: number; // 0..1, actual thrust as a fraction of TOGA available
  // Ground contact
  onGround: boolean;
  crashed: boolean; // simulation frozen until reset
  // Sidestick position after the rate limit (raw −1..1, before shaping)
  stickX: number;
  stickY: number;
  // Normal-law memory
  vDot: number; // m/s², last along-path acceleration
  rollRate: number; // rad/s, actual roll rate (lagged demand)
  gammaRef: number; // rad, flight path held while the pitch stick is neutral
  pitchNeutralTime: number; // s since the pitch stick returned to neutral
  alphaProt: boolean; // high-AoA protection: the stick commands α
  protExitTimer: number; // s the stick has been pushed while in α-prot
  hsp: boolean; // high-speed protection engaged
  speedBrakes: boolean; // speedbrakes auto-extended by the HSP
  thrustLock: ThrustLock;
  thrustLockLever: number; // lever position when α-floor engaged
  lowEnergy: boolean; // SPEED SPEED SPEED
};

// A.FLOOR: α-floor is commanding TOGA. TOGA LK: α is back below α-floor but
// TOGA stays locked until the pilot moves the thrust lever.
export type ThrustLock = "NONE" | "A.FLOOR" | "TOGA LK";

export const C = {
  // Aero, clean (A350-900)
  S: 443, // wing area, m² (official)
  CLmax: 1.4, // clean, 1 g stall (computed / plausible)
  CD0: 0.017, // max L/D ≈ 19.4, from a fuel-burn cross-check (estimate)
  k: 0.039, // induced drag factor (estimate)
  // Lift slope rises with Mach: 4.6/rad below M0.5 to 5.8/rad at M0.85
  // (estimate), so cruise α reads 2–3°.
  CLalphaLow: 4.6,
  CLalphaHigh: 5.8,
  CLalphaMachLow: 0.5,
  CLalphaMachHigh: 0.85,
  alpha0: (-2.5 * Math.PI) / 180, // zero-lift AoA, rad (CL0 ≈ 0.2, estimate)

  // Engines: 2 × Trent XWB-84
  thrustStatic: 749_000, // N, static SL TOGA, 2 × 374.5 kN (official, snippet)
  // TOGA lapse: thrustStatic·(1 − 0.00182·V + 1.8e-6·V²)·σ^0.66, V = TAS kt,
  // capped at the quadratic's minimum (computed, OpenAP fit)
  togaLapseA: 0.00182,
  togaLapseB: 1.8e-6,
  togaLapseVmaxKt: 505,
  sigmaExp: 0.66,
  mctFrac: 0.85, // MCT/FLX = 0.85·TOGA (official ratio, 317.6/374.5)
  clbFrac: 0.445, // CL = max(0.445·static·σ^0.66, 0.77·TOGA), ≤ MCT (computed)
  clbFracOfToga: 0.77,
  // Lever detents on 0..1, from lever angles 0/25/35/45° (A320-derived)
  leverCl: 25 / 45,
  leverMct: 35 / 45,
  // N1-like spool: rate-limited, thrust = TOGA·((n − 0.2)/0.8)^1.8.
  // Flight idle to 95 % go-around thrust in ≈7.2 s (CS 25.119: ≤ 8 s);
  // the rates are estimates.
  n1Idle: 0.22,
  n1Exp: 1.8,
  n1UpRateLow: 0.07, // /s below n 0.5
  n1UpRateMid: 0.12, // /s from 0.5 to 0.7
  n1UpRateHigh: 0.18, // /s above 0.7
  n1DownRate: 0.2, // /s (estimate)

  // Atmosphere / physics
  g: 9.80665,
  rho0: 1.225,
  p0: 101325,
  T0: 288.15,
  lapse: 0.0065, // K/m
  R: 287.05,
  gammaAir: 1.4,

  // Control law (A350 Normal Law, FCOM-derived)
  stickDeadband: 0.05, // both axes, rescaled so output starts at 0
  // Non-linear stick gearing, like the Airbus sidestick: output =
  // (1 − e)·x + e·x³, so half deflection gives ~24 % authority (estimate).
  stickExpo: 0.7,
  stickRate: 4, // /s, stick position rate limit; no steps on grab/release (A320-derived)

  // Lateral law (FCOM DSC-27 extract unless noted)
  phiHold: (33 * Math.PI) / 180, // neutral spiral stability / turn comp limit
  phiMaxClean: (67 * Math.PI) / 180, // bank limit, clean
  phiMaxProt: (45 * Math.PI) / 180, // bank limit in α-prot, HSP, nose-down prot
  rollRateMax: (15 * Math.PI) / 180, // rad/s, full sidestick
  rollRateProt: (7.5 * Math.PI) / 180, // rad/s, in α-prot
  // Roll-back beyond 33°: 0 at 33°, 15°/s at 66°, 20°/s at 71° (A320-derived)
  rollBackAt66: (15 * Math.PI) / 180,
  rollBackAt71: (20 * Math.PI) / 180,
  rollBackOverLimit: (15 * Math.PI) / 180, // rad/s, above an active bank limit
  rollRateCmdMax: (20 * Math.PI) / 180, // rad/s, total roll-rate demand
  rollTau: 0.3, // s, roll-rate response lag (estimate)

  // Pitch / load-factor law
  thetaMax: (30 * Math.PI) / 180, // +30° pitch attitude limit (FAA SC)
  thetaMin: (-15 * Math.PI) / 180, // −15° pitch attitude limit (FAA SC)
  // Max pitch is reduced by up to 5° between VLS+25 and VLS+5 (A320-derived)
  thetaLowSpeedReductionDeg: 5,
  thetaProtGPerDeg: 0.1, // g per degree inside the attitude limits (estimate)
  nzMin: -1.0, // clean FBW (FAA SC)
  nzMax: 2.5, // clean (FAA SC)
  tauPitch: 0.5, // s, α response lag standing in for the short period
  pathHoldGain: 0.3, // 1/s, restores the held flight path (estimate)
  pathCaptureDelay: 1.0, // s after stick release before the path is captured

  // High-AoA protection, as fractions of CL (A320-derived; A350 values are
  // not public)
  clAlphaMaxFrac: 0.93, // CL(α_max) / CLmax (1 g stall)
  clFloorFrac: 0.9, // CL(α_floor) / CL(α_max)
  clProtFrac: 0.79, // CL(α_prot) / CL(α_max)
  vlsFactor: 1.28, // VLS / VS1g, clean (A320-derived)
  alphaProtSpeedDampDegPerKts: 0.8, // α-prot phugoid damping (A320-derived)
  alphaProtPitchWashoutDeg: 22.5, // α-prot command reduced above this pitch (A320-derived)
  protExitStick: -0.5, // full exit push
  protExitDelay: 0.5, // s of a light push to exit
  floorMaxMach: 0.6, // α-floor inhibited above this Mach (A320-derived)
  floorMinAltFt: 100, // α-floor inhibited below this height (A320-derived)
  togaLkClearLever: 0.05, // lever movement that clears TOGA LK (game choice)

  // High-speed protection (FAA SC / Airbus Safety First; gains estimated)
  vmoKt: 340, // CAS, knots
  mmo: 0.89,
  hspTriggerKt: 10, // engages at VMO+10 kt (or MMO+0.02) ...
  hspAnticipationS: 3, // ... earlier when accelerating
  hspGainGPerKt: 0.03, // nose-up g per knot of predicted overspeed
  hspMaxG: 0.75, // nose-up authority (A320-derived)
  hspFwdFadeKt: 25, // forward stick authority gone at this predicted overspeed
  speedBrakeCD: 0.025, // auto speedbrake drag increment (estimate)

  // Ground (touchdown classification thresholds are game design choices)
  crashSinkFpm: 1000, // touchdown sink rate that counts as a crash
  crashBankDeg: 10, // wingtip / nacelle strike at touchdown
  rotationMaxDeg: 10, // pitch reached with full aft stick on the ground
  rotationRateDeg: 3, // °/s, rotation and de-rotation rate
  groundRollLevelRateDeg: 10, // °/s, wings level after touchdown
  muRoll: 0.02, // rolling friction (computed)
  brakeDecel: 1.2, // m/s², autobrake with levers at idle (A320-derived)
  spoilerCD: 0.06, // ground spoiler drag increment, levers at idle (estimate)
  idleLeverMax: 0.05, // lever below this counts as IDLE

  // Initial condition: level on the localizer at 3,000 ft and 210 kt,
  // 12 NM out and below the glideslope, which is intercepted at ~9.3 NM
  initAltFt: 3000,
  initCasKt: 210,
  initHeadingDeg: 90,
  initMass: 190_000, // kg, typical approach weight (estimate; MLW 207 t)
};

export const D2R = Math.PI / 180;
export const R2D = 180 / Math.PI;
export const MS_TO_KT = 1.94384;
export const KT_TO_MS = 1 / MS_TO_KT;
export const M_TO_FT = 3.28084;
export const FT_TO_M = 1 / M_TO_FT;
export const MS_TO_FPM = 196.85;
