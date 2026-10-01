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
  thrustCmd: number; // 0..1, commanded
  thrustPct: number; // 0..1, actual (lagged)
  // Ground contact
  onGround: boolean;
  crashed: boolean; // simulation frozen until reset
};

export const C = {
  // Aero (A350-900 public-data ballparks)
  S: 443, // wing area, m²
  CLalpha: 5.5, // per rad
  CLmax: 1.4, // clean
  CD0: 0.020,
  k: 0.043, // induced drag factor, L/D_max ≈ 17
  alpha0: 0, // zero-lift AoA, rad

  // Engines (2× Trent XWB-84, SL static total)
  TmaxSL: 750_000, // N

  // Atmosphere / physics
  g: 9.80665,
  rho0: 1.225,
  p0: 101325,
  T0: 288.15,
  lapse: 0.0065, // K/m
  R: 287.05,
  gammaAir: 1.4,

  // Control law (A350 Normal Law, FCOM-derived)
  tauThrust: 2.0, // s, first-order thrust lag

  // Lateral law
  phiHold: (33 * Math.PI) / 180, // knee for spiral stability + turn comp
  phiMaxClean: (67 * Math.PI) / 180, // bank limit, clean
  phiMaxProt: (45 * Math.PI) / 180, // bank limit when a protection is active
  rollRateMax: (15 * Math.PI) / 180, // rad/s, full sidestick
  rollRateProt: (7.5 * Math.PI) / 180, // rad/s, under α-prot
  rollBackTau: 4, // s, time const to roll back toward 33° beyond knee

  // Pitch / load-factor law
  thetaMax: (30 * Math.PI) / 180, // FCOM: +30° pitch attitude limit
  thetaMin: (-15 * Math.PI) / 180, // FCOM: -15° pitch attitude limit
  nzMin: -1.0, // clean FBW
  nzMax: 2.5, // clean 

  // α-protection
  alphaProtFrac: 0.9, // α_prot ≈ 0.9·α_max
  // High-speed protection
  vmoKt: 340, // CAS, m/s converted at use site
  vmoBiasRangeKt: 20, // CAS overshoot to ramp full nose-up bias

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

  // Initial condition: on the localizer and glideslope, 10 NM out
  initCasKt: 250,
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
