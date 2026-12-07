import type { AutobrakeMode } from "./profile";

export type AircraftState = {
  // Position (NED frame, metres). z is positive down, so altitude above mean
  // sea level = -z.
  x: number;
  y: number;
  z: number;
  // Kinematics, relative to the air (sim/aircraft/kinematics.ts gives the
  // motion over the ground)
  vTAS: number; // true airspeed, m/s
  gamma: number; // flight-path angle through the air, rad
  psi: number; // heading, rad (0 = north, π/2 = east); the air velocity's direction
  // Sideslip, rad: the nose to the right (+) of the air velocity, from the
  // rudder (profiles with one: RudderSpec); the nose's heading is psi + beta
  // (kinematics.ts, noseHeading). Absent: none.
  beta?: number;
  phi: number; // bank, rad
  theta: number; // pitch, rad
  alpha: number; // angle of attack, rad
  // Mass + thrust
  mass: number; // kg
  thrustCmd: number; // thrust lever: 0 IDLE … 1 TOGA, negative = reverse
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
  speedBrakes: boolean; // speedbrakes auto-extended by the HSP (A350)
  thrustLock: ThrustLock;
  thrustLockLever: number; // lever position when α-floor engaged
  lowEnergy: boolean; // SPEED SPEED SPEED
  // kt/s, the deceleration the FAC's low-energy law smooths (profiles with
  // lowEnergy.fcom; absent from the others' states)
  leDecelKtS?: number;
  flareTheta: number | null; // rad, flare-law attitude reference; null above it
  // The wind at the aircraft at this step, m/s towards north, east and up
  // (sim/world/wind.ts); zero in still air.
  windN: number;
  windE: number;
  windU: number;
  // rad/s, pitch rate of the pitch-rate law (profiles with pitchRateLaw;
  // absent = 0, and absent from the others' states)
  pitchRate?: number;
  // Flare law (profiles with a flare law; absent from the others' states)
  flareLaw?: FlareLawState;
  // Landing gear (profiles with a landingGear; absent from the others')
  gear?: GearState;

  // Systems. Profiles without a system keep its fields at their defaults
  // (clean, gear down, everything stowed).
  flapsLever: number; // 0, 1, 2, 3, 4 = FULL
  confTarget: number; // ladder index the slats and flaps are moving to
  confPos: number; // ladder position: 0 = CONF 0 … 5 = FULL, fractional in transit
  takeoffConf: boolean; // no flap step retracted since lift-off (take-off VLS)
  gearDown: boolean; // gear lever
  gearPos: number; // 0 up and locked … 1 down and locked
  speedbrakeLever: number; // 0 RET … 1 FULL
  speedbrakePos: number; // 0..1, flight spoilers as speedbrakes
  spoilersArmed: boolean; // ground spoilers
  groundSpoilerPos: number; // 0..1
  reverser: number; // 0 stowed … 1 deployed
  autobrake: AutobrakeMode; // armed mode
  autobrakeSel: AutobrakeMode; // last selection, so a disarm sticks
  autobrakeActive: boolean; // braking now
  autobrakeTimer: number; // s since the ground spoilers extended
  landed: boolean; // on the ground after a touchdown (not a take-off roll)
  flexFrac: number; // FLX thrust as a fraction of TOGA; 0 = no FLEX TEMP
};

// The flare law's memory (A320 ELAC, after FlyByWire's A32NX). GROUND
// after a touchdown until 50 ft is passed climbing; FLIGHT; FLARE below
// 50 ft descending, flareTheta then holding its attitude reference.
export type FlareLawState = {
  mode: "GROUND" | "FLIGHT" | "FLARE";
  thetaFilt: number; // rad, the attitude lag-filtered, memorised at 50 ft
  rampDegS: number; // the reference's descent rate to its target
  weight: number; // 0..1, the flare law's share of the pitch order
  refDeg: number; // the attitude reference (kept while the law fades out)
  cmdDeg: number; // commanded attitude after its lag and rate limit
};

// The main gear's shock absorbers and the wheels on the ground.
export type GearState = {
  strut: number; // m, main shock absorber compression
  vz: number; // m/s, the CG's vertical speed on the wheels (up +)
  load: number; // main gear vertical force / weight (0 in the air)
  noseDown: boolean; // nose wheel on the ground
  tailStrike: boolean; // the tail has touched since the start
  sinkFpm: number; // the main wheels' sink rate at the last touchdown
};

// A.FLOOR: α-floor is commanding TOGA. TOGA LK: α is back below α-floor but
// TOGA stays locked until the pilot moves the thrust lever.
export type ThrustLock = "NONE" | "A.FLOOR" | "TOGA LK";
