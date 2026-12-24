// The PFD's moving parts' values (see live.ts), with no React Native
// import, so what computes them (pfdData.ts) loads in the Node tests.
export type PfdLive = {
  simSeconds: number; // windshield animation clock, held when the simulation stops
  taxiSeconds: number; // airport traffic starts on final, including after a long intercept
  pitchDeg: number;
  bankDeg: number;
  // Not wrapped to 0–360, so the heading scales move on through north
  // (see unwrapDeg); the scales label it modulo 360.
  headingDeg: number;
  iasKt: number;
  // The standby airspeed (the ISIS, on the standby pitot, probe 3): the
  // true one, but in an air data failure (sim/failures/airdata.ts).
  stbyKt: number;
  altFt: number;
  vsFpm: number;
  fpaDeg: number;
  driftDeg: number;
  fdPitchDeg: number; // flight director orders, 0 when the bars are off
  fdBankDeg: number;
  // The flight path director's orders (TRK-FPA), 0 when it is off.
  fpdFpaDeg: number;
  fpdBankDeg: number;
  // ROLL OUT's yaw bar: the steering order, −1..1 (right +), 0 when off.
  fdYaw: number;
  // The sideslip index off its centre, degrees, right + (the engine
  // failure's practice, components/efato; elsewhere it stays centred).
  slipDeg: number;
  // Where the aircraft is, m north and east: the ND's map moves with it.
  northM: number;
  eastM: number;
  // Radio height, ft (the rising ground, the altitude scale's ground
  // reference); NO_RA when there is none.
  raFt: number;
  // The pilots' eyes above the runway, ft (the windshield's view); NO_EYE
  // when the profile does not place them.
  eyeFt: number;
};

export const NO_RA = 8192;
export const NO_EYE = -1;

