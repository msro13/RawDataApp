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
