// Landing gear on the ground: where the wheels, the tail and the radio
// altimeter antennas are on the airframe, the main gear's shock absorbers
// (an air spring with orifice damping), ground effect, and the ground's hold
// on the pitch attitude. Only profiles with a `landingGear` use it; the
// others touch down as a point at their centre of gravity, as the A350 game
// always has.
//
// Heights are of the centre of gravity (CG) above the ground, metres. A point
// on the airframe is given from the CG, forward / down / right in the body
// axes; θ nose up and φ right wing down are positive.
import { M_TO_FT, PHYS } from "../units";
import type { AircraftProfile, LandingGearSpec } from "./profile";
import type { AircraftState } from "./state";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// How far below the CG a body point is, in the earth's vertical (positive
// down): x forward, y right, z down, metres.
function depth(theta: number, phi: number, x: number, y: number, z: number): number {
  return -Math.sin(theta) * x + Math.cos(theta) * Math.sin(phi) * y + Math.cos(theta) * Math.cos(phi) * z;
}

// CG height at which the lower main wheel just touches with its shock
// absorber fully extended. Below it, the difference is the compression.
export function mainFreeHeight(g: LandingGearSpec, theta: number, phi: number): number {
  return depth(theta, phi, -g.main.aftM, g.main.halfTrackM * Math.sign(phi || 1), g.main.belowM);
}

// Height of the lower main wheel (extended) above the ground.
export function mainWheelHeight(g: LandingGearSpec, hCg: number, theta: number, phi: number): number {
  return hCg - mainFreeHeight(g, theta, phi);
}

// Height of the nose wheel above the ground, its shock absorber at its static
// compression (the nose gear is rigid in this model).
export function noseWheelHeight(g: LandingGearSpec, hCg: number, theta: number, phi: number): number {
  return hCg - depth(theta, phi, g.nose.fwdM, 0, g.nose.belowM);
}

// Height of the rear fuselage's lowest point (the tail strike point).
export function tailHeight(g: LandingGearSpec, hCg: number, theta: number, phi: number): number {
  return hCg - depth(theta, phi, -g.tail.aftM, 0, -g.tail.aboveM);
}

// Pitch at which the nose wheel rests on the ground for this CG height.
export function noseDownPitch(g: LandingGearSpec, hCg: number): number {
  return Math.atan2(g.nose.belowM - hCg, g.nose.fwdM);
}

// Pitch at which the tail touches for this CG height.
export function tailStrikePitch(g: LandingGearSpec, hCg: number): number {
  // h + a·cosθ − d·sinθ = 0, solved for θ (a above, d aft of the CG).
  const { aftM: d, aboveM: a } = g.tail;
  const r = Math.hypot(a, d);
  return Math.atan2(a, d) + Math.asin(clamp(hCg / r, -1, 1));
}

// How high a point fwd ahead of and above the CG is over it, m.
const over = (theta: number, phi: number, fwdM: number, aboveM: number) => -depth(theta, phi, fwdM, 0, -aboveM);

// The glideslope antenna's height over the CG, m: the ILS deviations are
// the antenna's. None without a gear model (the CG stands in).
export function ilsAntennaUpM(p: AircraftProfile, s: Pick<AircraftState, "theta" | "phi">): number {
  const g = p.landingGear;
  return g ? over(s.theta, s.phi, g.ilsAntenna.fwdM, g.ilsAntenna.aboveM) : 0;
}

// The pilots' eyes' height over the CG, m; null without a gear model.
export function eyeUpM(p: AircraftProfile, s: Pick<AircraftState, "theta" | "phi">): number | null {
  const g = p.landingGear;
  return g ? over(s.theta, s.phi, g.eye.fwdM, g.eye.aboveM) : null;
}

// The pitch at which the tail touches with the main shock absorbers fully
// compressed: the PFD's tail strike limit (FCOM: 11.7°).
export function tailStrikeLimit(g: LandingGearSpec): number {
  let theta = 0.2;
  for (let k = 0; k < 20; k++) theta = tailStrikePitch(g, mainFreeHeight(g, theta, 0) - g.strut.strokeM);
  return theta;
}

// The CG height at rest on the ground (main and nose gear at their static
// compression, pitch at rest).
export function staticCgHeight(g: LandingGearSpec): number {
  return g.main.belowM - g.strut.staticM;
}

// Main gear shock absorbers, both together: vertical force (N) for the
// compression s (m) and its rate (m/s, compressing positive). The spring
// rises from its preload to the static force at the static compression and
// on, steeper, to the end of the stroke (a gas spring's shape); the tyres
// take the first tyreM of travel. Past the stroke the gear bottoms out on
// its tyres. Orifice damping, stronger extending.
export function strutForce(g: LandingGearSpec, s: number, sDot: number): number {
  if (s <= 0) return 0;
  const st = g.strut;
  const fStatic = g.mainShare * st.refMassKg * PHYS.g;
  const x = Math.min(s, st.strokeM) / st.staticM;
  const spring =
    fStatic * (st.preload + (1 - st.preload) * Math.pow(x, st.exponent)) * Math.min(1, s / st.tyreM) +
    (s > st.strokeM ? st.bottomStiffness * (s - st.strokeM) : 0);
  const v = Math.abs(sDot);
  const damping =
    Math.sign(sDot) * (st.dampLinear * v + st.dampQuad * v * v) * (sDot < 0 ? st.reboundFactor : 1);
  // A strut can push, never pull the aircraft down.
  return Math.max(0, spring + damping);
}

// Ground effect on lift and induced drag, for the wing's height above the
// ground (here the CG's). Lifting-line image vortex (McCormick, Aerodynamics,
// Aeronautics and Flight Mechanics): the induced drag is the free-air one
// times σ = (16h/b)²/(1 + (16h/b)²), and the downwash the ground takes away
// raises the effective α by (1 − σ)·k·CL, k = 1/(πAe) the profile's induced
// drag factor, so lift rises by the factor 1 + CLα·k·(1 − σ) at the same α.
// About 7 % at the A320's touchdown, under 1 % by 30 ft.
export function groundEffect(
  g: LandingGearSpec,
  hCg: number,
  cla: number,
  k: number
): { lift: number; inducedDrag: number } {
  const h = Math.max(hCg, 0.1) / g.spanM;
  if (h >= 1) return { lift: 1, inducedDrag: 1 };
  const x = (16 * h) ** 2;
  const sigma = x / (1 + x);
  return { lift: 1 + cla * k * (1 - sigma), inducedDrag: sigma };
}

// How fast the lower main wheel is sinking (m/s, down positive): the CG's
// sink plus the pitch rate swinging the wheels, which sit behind the CG, down
// as the nose comes up.
export function mainWheelSink(g: LandingGearSpec, vzUp: number, theta: number, pitchRate: number): number {
  return -vzUp + pitchRate * (g.main.aftM * Math.cos(theta) + g.main.belowM * Math.sin(theta));
}

// --- Radio altimeter (Thales ALA-52B, two per aircraft) -------------------
// After the FlyByWire A32NX model: a transmitting and a receiving antenna
// under the rear fuselage; the radio wave's path from one to the ground and
// back to the other, plus the cables, less the installation delay the set
// is calibrated for (57 ft on the A320), halved. It reads about 0 ft at rest
// and about the main gear's height on the approach (FCOM PRO-NOR-SOP-19
// p.562: main gear 34 ft over the threshold). 1/8 ft resolution; no reading
// (NCD) beyond 45° of pitch or 44° of bank, or above 8,192 ft.
export type RadioAltitude = number | null; // ft; null = no computed data

export function radioAltimeters(g: LandingGearSpec, hCg: number, theta: number, phi: number): RadioAltitude[] {
  if (Math.abs(theta) > (45 * Math.PI) / 180 || Math.abs(phi) > (44 * Math.PI) / 180) {
    return g.radioAltimeters.map(() => null);
  }
  return g.radioAltimeters.map((ra) => {
    const heightFt = (aftM: number) =>
      Math.max(0, (hCg - Math.sin(theta) * aftM - ra.belowM) * M_TO_FT);
    const a = heightFt(ra.txAftM);
    const b = heightFt(ra.rxAftM);
    const across = Math.cos(theta) * Math.abs(ra.txAftM - ra.rxAftM) * M_TO_FT;
    const path = ra.cableFt * 2 + Math.hypot(a + b, across);
    if (path >= 10_200) return null;
    const ft = (path - g.raInstallationDelayFt) / 2;
    return ft > 8192 ? null : Math.round(ft * 8) / 8;
  });
}

// The radio height the aircraft's systems use (RA 1, or RA 2 if RA 1 has no
// data), ft. Profiles without a landing gear model have no antennas: the
// CG's height above the ground stands in, never below zero.
export function radioHeightFt(p: AircraftProfile, s: AircraftState, groundElevM: number): RadioAltitude {
  const hCg = -s.z - groundElevM;
  const g = p.landingGear;
  if (!g) return Math.max(0, hCg * M_TO_FT);
  const [ra1, ra2] = radioAltimeters(g, hCg, s.theta, s.phi);
  return ra1 ?? ra2 ?? null;
}

// The same, never without a value: 8,192 ft standing in for no data (as the
// FWC treats an RA out of range).
export function radioHeightOr(p: AircraftProfile, s: AircraftState, groundElevM: number): number {
  return radioHeightFt(p, s, groundElevM) ?? 8192;
}

// Height of the lower main wheel above the ground, ft (the CG's height for
// profiles without a gear model).
export function wheelHeightFt(p: AircraftProfile, s: AircraftState, groundElevM: number): number {
  const hCg = -s.z - groundElevM;
  const g = p.landingGear;
  return (g ? mainWheelHeight(g, hCg, s.theta, s.phi) : hCg) * M_TO_FT;
}

