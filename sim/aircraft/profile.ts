// Everything aircraft-specific that the flight model and the Airbus normal law
// need. One object per type (profiles/); values and their sources are
// documented there. Angles in radians, speeds in knots, masses in kg, forces
// in N unless the name says otherwise.
export interface AircraftProfile {
  name: string;

  // Clean aerodynamics. Lift slope (per rad) rises linearly with Mach between
  // the two Mach points; alpha0 is the zero-lift angle of attack.
  S: number; // wing area, m²
  CLmax: number; // 1 g stall
  CD0: number;
  k: number; // induced drag factor
  CLalphaLow: number;
  CLalphaHigh: number;
  CLalphaMachLow: number;
  CLalphaMachHigh: number;
  alpha0: number;

  // Engines (total for all engines). TOGA lapse:
  // thrustStatic·(1 − A·V + B·V²)·σ^sigmaExp, V = TAS kt capped at
  // togaLapseVmaxKt. MCT = mctFrac·TOGA; CL = max(clbFrac·static·σ^exp,
  // clbFracOfToga·TOGA), capped at MCT.
  thrustStatic: number;
  togaLapseA: number;
  togaLapseB: number;
  togaLapseVmaxKt: number;
  sigmaExp: number;
  mctFrac: number;
  clbFrac: number;
  clbFracOfToga: number;
  // Lever positions of the CL and FLX/MCT detents on 0..1 (IDLE 0, TOGA 1).
  leverCl: number;
  leverMct: number;
  // N1-like spool state n: thrust = TOGA·((n − 0.2)/0.8)^n1Exp; rates in 1/s.
  n1Idle: number;
  n1Exp: number;
  n1UpRateLow: number;
  n1UpRateMid: number;
  n1UpRateHigh: number;
  n1DownRate: number;

  // Sidestick shaping
  stickDeadband: number;
  stickExpo: number;
  stickRate: number; // position rate limit, 1/s

  // Lateral normal law
  phiHold: number; // neutral spiral stability and turn compensation limit
  phiMaxClean: number;
  phiMaxProt: number;
  rollRateMax: number; // rad/s, full stick
  rollRateProt: number; // rad/s, in α-prot
  rollBackAt66: number; // rad/s
  rollBackAt71: number; // rad/s
  rollBackOverLimit: number; // rad/s
  rollRateCmdMax: number; // rad/s
  rollTau: number; // s

  // Pitch normal law and attitude protection
  thetaMax: number;
  thetaMin: number;
  thetaLowSpeedReductionDeg: number;
  thetaProtGPerDeg: number;
  nzMin: number;
  nzMax: number;
  tauPitch: number; // s
  pathHoldGain: number; // 1/s
  pathCaptureDelay: number; // s

  // High angle-of-attack protection, as fractions of CL
  clAlphaMaxFrac: number;
  clFloorFrac: number;
  clProtFrac: number;
  vlsFactor: number; // VLS / VS1g
  alphaProtSpeedDampDegPerKts: number;
  alphaProtPitchWashoutDeg: number;
  protExitStick: number;
  protExitDelay: number; // s
  floorMaxMach: number;
  floorMinAltFt: number;
  togaLkClearLever: number;

  // High-speed protection
  vmoKt: number;
  mmo: number;
  hspTriggerKt: number;
  hspAnticipationS: number;
  hspGainGPerKt: number;
  hspMaxG: number;
  hspFwdFadeKt: number;
  speedBrakeCD: number;

  // Ground
  crashSinkFpm: number;
  crashBankDeg: number;
  rotationMaxDeg: number;
  rotationRateDeg: number; // °/s
  groundRollLevelRateDeg: number; // °/s
  muRoll: number;
  brakeDecel: number; // m/s²
  spoilerCD: number;
  idleLeverMax: number;

  // Default initial condition
  initAltFt: number;
  initCasKt: number;
  initHeadingDeg: number;
  initMass: number;
}
