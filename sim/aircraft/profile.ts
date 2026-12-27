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

  // Sidestick shaping (pitchRateLaw has its own pitch gearing)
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
  // C*-like pitch law with the attitude as a state (A320). Absent: the
  // load-factor law above, α lagging its target (the A350 game's).
  pitchRateLaw?: PitchRateLawSpec;
  // The aerodynamic stall (A320); absent, the lift stays linear (the A350
  // game's).
  stall?: StallSpec;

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
  // TOGA LK is cancelled only by disconnecting the A/THR (Inputs.athrOff),
  // not by moving the lever (A320: general knowledge, the FCOM's "to cancel
  // ALPHA FLOOR or TOGA LK, disconnect the A/THR"). Absent: the lever.
  togaLkClearByAthrOff?: boolean;
  // SPEED SPEED SPEED only from this configuration (ladder index) and inside
  // this radio-height window. Absent: always available.
  lowEnergy?: {
    minConf: number;
    raFt: readonly [number, number];
    // The FAC's threshold (FCOM DSC-22_40, LOW-ENERGY WARNING): the warning
    // comes below VLS by an amount the flight path angle and the
    // deceleration set (lowEnergyThresholdKt), inhibited at TOGA and by
    // α-floor. Absent: below VLS, decelerating, with the thrust under half.
    fcom?: LowEnergyLaw;
  };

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
  steering?: SteeringSpec;
  rudder?: RudderSpec;
  flare?: FlareSpec;
  // Wheels, shock absorbers, tail and radio altimeters on the airframe
  // (sim/aircraft/gear.ts). Absent: the aircraft touches down as a point at
  // its CG, rigidly, and its height stands in for the radio height.
  landingGear?: LandingGearSpec;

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
  takeoffVlsFactor: number; // VLS / VS1g from take-off until a flap step is retracted
  // VMCA maximum certified, CAS: until then VLS is at least the lower of
  // V2/1.05 and 1.05 times it (FCOM PRO-SUP-10 p.799).
  vmcaMaxKt?: number;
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

// The rudder (decided 7 Dec 2026, the user: a rudder control, to decrab in
// a crosswind's flare). The pedals (Inputs.rudder, −1..1, right +) command
// a sideslip, the nose to the right of the path through the air, up to
// maxSideslipDeg at full pedal, reached with a lag (tauS); its side force
// turns the path toward the nose, sideForceG (g per radian of sideslip) at
// refKt and with the dynamic pressure. The wheels then touch down where the
// nose points, with whatever crab is left (the FCTM's partial decrab, up to
// about 5°, NO-170 p.202); on the runway the pedals steer as the stick's
// left and right do (SteeringSpec). Without it a profile flies coordinated,
// and touches down lined up with its track.
export interface RudderSpec {
  maxSideslipDeg: number;
  tauS: number;
  sideForceG: number;
  refKt: number;
}

// Steering on the ground (decided 17 Nov 2026, the user: after the
// touchdown the sidestick's left and right steer the aircraft on the
// runway). The game has no rudder pedals, so the stick's roll axis stands
// in for them: the nose wheel at low speed and the rudder at high speed,
// as one rate of turn. The nose wheel turns up to maxDeg each way, the
// turn of a wheelbase (the landing gear's, nose to main wheels) rolling at
// the ground speed; above about 20 kt the side force the tyres and the
// rudder can give, latAccelG, limits it. Needs the landing gear.
export interface SteeringSpec {
  maxDeg: number;
  latAccelG: number;
}

// Pitch normal law as the A320 flies it (C*): the sidestick demands a
// load-factor increment, linear with deflection, flown as the steady pitch
// rate g·Δn/V of a pull-up plus a load-factor term that weighs more as the
// speed rises: pitch rate at low speed, load factor at high speed. With the
// stick at neutral the attitude stays where the pilot left it while the
// flight path catches up with it, and the integrator then holds it. Pitch
// rate and attitude are states and α is the attitude minus the flight
// path, so letting go cannot drop the nose. The load-factor limits and the
// protections are the profile's usual fields.
export interface PitchRateLawSpec {
  // C* crossover speed (TAS, m/s). While the load factor builds, its error
  // adds g/crossoverMs of pitch rate per g (never beyond full deflection's
  // steady pitch rate): V/crossoverMs times the pitch-rate term, so the
  // response is mostly pitch rate below it and load factor above it.
  crossoverMs: number;
  tauQ: number; // s, pitch-rate response (stands in for the short period)
  holdGain: number; // 1/s, attitude closing on the one that holds the path
  // 1/s, how fast α follows an α or load-factor order (autopilot, flare
  // law, α-prot) and is kept within α-max and the load-factor limits
  alphaGain: number;
  // Pitch gearing after the dead band, as stickExpo (0 = linear); the
  // touch sidestick maps the thumb linearly, so this is its only curve.
  stickExpo: number;
}

// The aerodynamic stall, past the stall's α (the clean or the
// configuration's CLmax): the lift falls with the α beyond it, down to a
// floor; the drag rises; the nose drops at a pitch-break rate the pitch law
// can hold back only so far, and no further than maxExcessDeg past the
// stall (the elevator's authority). Only alternate law reaches it (normal
// law stops at α-max, below it). The game's estimates (STALL RECOVERY drill,
// 8 Dec 2026): no published figures for the A320's post-stall lift.
export interface StallSpec {
  liftLossPerDeg: number; // share of the stall's CL lost per degree beyond it
  liftFloor: number; // the least share left
  dragPerDeg: number; // CD added per degree beyond
  breakDegS: number; // the pitch break's nose-down rate, fully developed
  breakRampDeg: number; // degrees beyond the stall for it to develop
  maxExcessDeg: number; // the deepest stall the elevator can hold
}

// Flare law (A320 ELAC): descending through memAltFt radio height the pitch
// attitude, filtered over memFilterS, is memorised and becomes the reference
// the stick moves; below rampAltFt the reference sinks to targetDeg in
// rampTimeS from where it was, so the pilot has to pull to flare. The law
// fades in over blendInS and back out over blendOutS; climbing above
// memAltFt (a go-around) returns to the flight law, and after a touchdown
// it waits until the aircraft is above memAltFt again.
export interface FlareSpec {
  beginFt: number; // where the pilot begins the flare, RA (the game's cue)
  // The autopilot's flare (sim/autoflight): begun between these heights, at
  // the sink rate's height over tauS, to sinkFps at the touchdown.
  autoland: { raFt: readonly [number, number]; tauS: number; sinkFps: number };
  memAltFt: number;
  rampAltFt: number;
  targetDeg: number;
  rampTimeS: number; // memorised attitude to targetDeg
  memFilterS: number; // s, lag on the attitude that is memorised
  blendInS: number;
  blendOutS: number;
  stickDeg: number; // attitude added by full aft stick
  // The flare's own stick gearing, as stickExpo (0 = linear); absent, the
  // pitch law's.
  stickExpo?: number;
  // s: the attitude error is taken from where the attitude will be this
  // long ahead at its pitch rate, the law's pitch-rate damping; absent, 0.
  rateDampS?: number;
  cmdLagS: number; // s, lag on the commanded attitude
  cmdRateDegS: number; // its rate limit
  // Load factor per degree of attitude error, by true airspeed (kt).
  gainGPerDeg: readonly (readonly [tasKt: number, g: number])[];
}

// A point on the airframe from the CG, metres.
export interface LandingGearSpec {
  // Main gear: the wheels' contact point with the shock absorbers fully
  // extended, behind and below the CG, and half the track.
  main: { aftM: number; belowM: number; halfTrackM: number };
  // Nose wheel's contact point, its shock absorber at its static compression.
  nose: { fwdM: number; belowM: number };
  // The rear fuselage's lowest point (tail strike).
  tail: { aftM: number; aboveM: number };
  mainShare: number; // share of the weight on the main gear at rest
  // Main gear shock absorbers (both together): the spring's force is the
  // static force (mainShare of refMassKg's weight, at staticM of
  // compression) times preload + (1 − preload)·(s/staticM)^exponent;
  // orifice damping, stronger extending.
  strut: {
    strokeM: number;
    staticM: number;
    refMassKg: number;
    preload: number;
    exponent: number;
    tyreM: number; // tyre travel before the strut's preload is reached
    dampLinear: number; // N·s/m
    dampQuad: number; // N·s²/m²
    reboundFactor: number;
    bottomStiffness: number; // N/m past the stroke
  };
  // Pitch on the main wheels after touchdown: the nose comes down at
  // derotationDegS with the stick at neutral, up to derotationMaxDegS with
  // it fully forward.
  derotationDegS: number;
  derotationMaxDegS: number;
  spanM: number; // for ground effect
  // The glideslope antenna (the ILS's reference: its height is the
  // threshold crossing height) and the pilots' eyes, ahead of and above the
  // CG.
  ilsAntenna: { fwdM: number; aboveM: number };
  eye: { fwdM: number; aboveM: number };
  // Radio altimeters: transmitting and receiving antennas behind and below
  // the CG, the cable's electric length per antenna.
  radioAltimeters: readonly { txAftM: number; rxAftM: number; belowM: number; cableFt: number }[];
  raInstallationDelayFt: number;
}

// The FAC's low-energy warning (FCOM DSC-22_40; the examples are FCTM
// SI-010 p.310 and OP-020 p.43, docs/extracts/systems/speeds.md): at a
// deceleration of 1 kt/s the warning comes at about VLS − 7/8 kt on a −3°
// path and VLS − 1/2 kt on −4°. The threshold is linear in the flight path
// angle and the deceleration through those points; the FCOM gives no other
// deceleration, so its rate (perDecelKtSKt) is an estimate.
export type LowEnergyLaw = {
  refFpaDeg: number; // −3
  belowVlsKt: number; // at refFpaDeg and refDecelKtS
  perFpaDegKt: number; // the threshold rises this much per degree steeper
  refDecelKtS: number; // 1
  perDecelKtSKt: number; // and this much per kt/s more deceleration
  decelTauS: number; // the deceleration's smoothing (turbulence)
};

// The speed below which the warning sounds: never above VLS (the FCOM's
// examples are all below it).
export function lowEnergyThresholdKt(law: LowEnergyLaw, vlsKt: number, fpaDeg: number, decelKtS: number): number {
  const below =
    law.belowVlsKt - law.perFpaDegKt * (law.refFpaDeg - fpaDeg) - law.perDecelKtSKt * (decelKtS - law.refDecelKtS);
  return vlsKt - Math.max(0, below);
}
