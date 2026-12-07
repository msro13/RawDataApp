// Motion over the ground: the air velocity (vTAS along γ and ψ) plus the
// wind the aircraft is in (the state's windN, windE and windU, as the ADIRS
// computes it). What the FPV, the track diamond, the vertical speed and the
// ND show. On the runway the wheels roll along the heading. In still air
// each reads exactly as the air value.
import type { RudderSpec } from "./profile";
import type { AircraftState } from "./state";

const TWO_PI = Math.PI * 2;
const wrap2pi = (x: number) => ((x % TWO_PI) + TWO_PI) % TWO_PI;
const wrapPi = (x: number) => wrap2pi(x + Math.PI) - Math.PI;

const still = (s: AircraftState) => s.windN === 0 && s.windE === 0 && s.windU === 0;

// Ground speed, m/s, horizontal.
export function groundSpeed(s: AircraftState): number {
  if (s.onGround) {
    return Math.max(0, s.vTAS + s.windN * Math.cos(s.psi) + s.windE * Math.sin(s.psi));
  }
  const h = s.vTAS * Math.cos(s.gamma);
  if (still(s)) return h;
  return Math.hypot(h * Math.cos(s.psi) + s.windN, h * Math.sin(s.psi) + s.windE);
}

// Track over the ground, rad (0 = north).
export function groundTrack(s: AircraftState): number {
  if (s.onGround || (s.windN === 0 && s.windE === 0)) return s.psi;
  const h = s.vTAS * Math.cos(s.gamma);
  return wrap2pi(Math.atan2(h * Math.sin(s.psi) + s.windE, h * Math.cos(s.psi) + s.windN));
}

// Where the nose points, rad (0 = north): the air path's direction and the
// rudder's sideslip (state.beta). The heading the PFD, the ND and the
// windshield show.
export function noseHeading(s: AircraftState): number {
  return s.beta ? wrap2pi(s.psi + s.beta) : s.psi;
}

// The bank into the wind that holds the path straight against the rudder's
// sideslip, rad (right +): its lift's turn cancels the side force's (the
// FCTM's "a little bank into wind" in a decrabbed flare, NO-170 p.202).
export function sideslipBank(rs: RudderSpec, s: AircraftState): number {
  const ref = (rs.refKt * 1852) / 3600;
  return -rs.sideForceG * (s.beta ?? 0) * (s.vTAS / ref) ** 2;
}

// Drift: the track's angle from the heading the nose shows, rad, positive
// to the right; with the rudder's sideslip, the crab left.
export function driftAngle(s: AircraftState): number {
  return wrapPi(groundTrack(s) - noseHeading(s));
}

// Vertical speed, m/s, positive up (inertial, as the PFD shows it).
export function verticalSpeed(s: AircraftState): number {
  if (s.onGround) return 0;
  return s.vTAS * Math.sin(s.gamma) + s.windU;
}

// Flight path angle over the ground, rad: where the FPV sits.
export function flightPathAngle(s: AircraftState): number {
  if (still(s)) return s.gamma;
  return Math.atan2(verticalSpeed(s), groundSpeed(s));
}
