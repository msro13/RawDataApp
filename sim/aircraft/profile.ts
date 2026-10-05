// Everything aircraft-specific that the flight model and the Airbus normal law
// need. One object per type (profiles/); values and their sources are
// documented there. Angles in radians, speeds in knots, masses in kg, forces
// in N unless the name says otherwise.
//
// The top-level aerodynamic fields describe the clean configuration. The
// systems further down (high lift, gear, spoilers, reversers, brakes, flare
// law) are optional: a profile without them keeps the simple model the A350
// game was built on.
export interface AircraftProfile {
  name: string;

  // Clean aerodynamics. Lift slope (per rad) rises linearly with Mach between
  // the two Mach points; alpha0 is the zero-lift angle of attack.
  S: number; // wing area, m²
  CLmax: number; // clean, 1 g stall
  CD0: number;
  k: number; // induced drag factor
  CLalphaLow: number;
  CLalphaHigh: number;
  CLalphaMachLow: number;
  CLalphaMachHigh: number;
  alpha0: number;
  // Drag rise: ΔCD0 by Mach, interpolated linearly, zero below the first row.
  waveDrag?: readonly (readonly [mach: number, dCD: number])[];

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
  // How the lever sets manual thrust between the detents. "n1": the lever
  // commands N1, linear between the N1 of the detent ratings, as the FADEC
  // does, so level flight sits about half-way between IDLE and CL. Absent:
  // thrust linear between the ratings (the A350 game's original law).
  leverLaw?: "n1";
  // N1-like spool state n: thrust = TOGA·((n − 0.2)/0.8)^n1Exp; rates in 1/s.
  n1Idle: number;
  // Approach idle: the higher idle the FADEC selects in flight with the slats
  // extended, for a quicker go-around spool-up.
  n1IdleApproach?: number;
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

  // Pitch normal law and attitude protection (clean values)
  thetaMax: number;
  thetaMin: number;
  thetaLowSpeedReductionDeg: number;
  thetaProtGPerDeg: number;
  nzMin: number;
  nzMax: number;
  tauPitch: number; // s
  pathHoldGain: number; // 1/s
  pathCaptureDelay: number; // s

  // High angle-of-attack protection, as fractions of CL (clean values)
  clAlphaMaxFrac: number;
  clFloorFrac: number;
  clProtFrac: number;
  vlsFactor: number; // VLS / VS1g
  alphaProtSpeedDampDegPerKts: number;
  alphaProtPitchWashoutDeg: number;
  protExitStick: number;
  protExitDelay: number; // s
  floorMaxMach: number;
  floorMinAltFt: number; // height above the ground
  togaLkClearLever: number;
  // SPEED SPEED SPEED only from this configuration (ladder index) and inside
  // this radio-height window. Absent: always available.
  lowEnergy?: { minConf: number; raFt: readonly [number, number] };

  // High-speed protection
  vmoKt: number;
  mmo: number;
  hspTriggerKt: number;
  hspAnticipationS: number;
  hspGainGPerKt: number;
  hspMaxG: number;
  hspFwdFadeKt: number;
  // Drag of the speedbrakes the HSP extends by itself (A350). Absent: the
  // protection does not use the speedbrakes.
  speedBrakeCD?: number;

  // Ground (touchdown classification thresholds are game design choices)
  crashSinkFpm: number;
  crashBankDeg: number;
  rotationMaxDeg: number;
  rotationRateDeg: number; // °/s
  groundRollLevelRateDeg: number; // °/s
  muRoll: number;
  idleLeverMax: number;
  // Simple landing roll for profiles without ground spoilers and brakes:
  // whenever the levers are at idle, a fixed deceleration and spoiler drag.
  brakeDecel?: number; // m/s²
  spoilerCD?: number;

  // Systems (A320 family)
  highLift?: HighLift;
  gear?: GearSpec;
  speedbrake?: SpeedbrakeSpec;
  groundSpoilers?: GroundSpoilerSpec;
  reverser?: ReverserSpec;
  brakes?: BrakeSpec;
  flare?: FlareSpec;

  // Default initial condition
  initAltFt: number;
  initCasKt: number;
  initHeadingDeg: number;
  initMass: number;
}

// Slat/flap configurations in extension order. CONF 0 is the clean
// configuration the top-level profile fields describe.
export type ConfId = "0" | "1" | "1+F" | "2" | "3" | "FULL";

// Positions of the flaps lever: 0, 1, 2, 3, 4 = FULL.
export const FLAPS_LEVER_CONF: readonly ConfId[] = ["0", "1", "2", "3", "FULL"];

export interface HighLiftConfig {
  id: ConfId;
  slatsDeg: number;
  flapsDeg: number;
  CLmax: number; // 1 g stall
  CLalpha: number; // per rad (low speed only, so no Mach effect)
  alpha0: number;
  CD0: number;
  k: number;
  clProtFrac: number; // as the clean fields
  clFloorFrac: number;
  vfeKt: number;
  vlsFactor: number;
  nzMin: number;
  nzMax: number;
  thetaMax: number;
  transitS: number; // s from the previous configuration to this one
}

export interface HighLift {
  configs: readonly HighLiftConfig[]; // CONF 1 … FULL, in extension order
  // Lever 1 in flight: CONF 1+F becomes CONF 1 above this speed (flap
  // auto-retraction), and CONF 1 is selected instead of 1+F above it.
  autoRetractKt: number;
  takeoffVlsFactor: number; // VLS / VS1g from lift-off to the first lever move
  sFactor: number; // S speed / VS1g clean
  fFactor: number; // F speed / VS1g in CONF 1+F
}

export interface GearSpec {
  CD0: number; // drag increment, gear down and locked
  extendS: number;
  retractS: number;
  vleKt: number;
  mle: number;
}

// Flight spoilers used as speedbrakes, from the speedbrake lever.
export interface SpeedbrakeSpec {
  CD0: number; // drag increment at full extension
  liftLossCL: number; // CL lost at full extension (raises VLS)
  fullS: number; // s from retracted to full
}

// Lift dumpers on the ground.
export interface GroundSpoilerSpec {
  CD0: number;
  liftFactor: number; // lift remaining with the spoilers fully extended
  fullS: number;
  minArmedRtoKt: number; // armed: an RTO above this speed extends them
}

export interface ReverserSpec {
  efficiency: number; // reverse thrust / forward thrust at the same N1
  n1Max: number; // spool state at MAX REV
  deployS: number;
}

export type AutobrakeMode = "OFF" | "LO" | "MED" | "MAX";

export interface BrakeSpec {
  muMax: number; // braking friction available, dry runway with anti-skid
  // Autobrake: target deceleration (m/s²) and delay after the ground spoilers
  // extend. MAX brakes as hard as the friction allows, at once.
  autobrakeDecel: { LO: number; MED: number };
  autobrakeDelayS: { LO: number; MED: number };
  pedalDisarm: number; // pedal deflection (0..1) that disarms the autobrake
}

// Flare law: below memAltFt the pitch attitude is memorised and becomes the
// reference the stick moves; below rampAltFt the reference ramps down to
// targetDeg, so the pilot has to pull to flare.
export interface FlareSpec {
  memAltFt: number;
  rampAltFt: number;
  targetDeg: number;
  rampRateDegS: number;
  stickDeg: number; // attitude added by full aft stick
  gainGPerDeg: number; // load factor per degree of attitude error
}
