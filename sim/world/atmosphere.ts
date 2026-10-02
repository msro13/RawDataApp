import { PHYS } from "../units";

export type AtmosphereSample = {
  rho: number; // kg/m³
  a: number; // speed of sound, m/s
  p: number; // Pa
  T: number; // K
};

const TROPOPAUSE_M = 11_000;
const T_TROPO = PHYS.T0 - PHYS.lapse * TROPOPAUSE_M;
const P_TROPO =
  PHYS.p0 * Math.pow(T_TROPO / PHYS.T0, PHYS.g / (PHYS.lapse * PHYS.R));
const A0 = Math.sqrt(PHYS.gammaAir * PHYS.R * PHYS.T0); // sea-level speed of sound

export function isa(altitudeM: number): AtmosphereSample {
  const h = Math.max(0, altitudeM);
  let T: number;
  let p: number;
  if (h < TROPOPAUSE_M) {
    T = PHYS.T0 - PHYS.lapse * h;
    p = PHYS.p0 * Math.pow(T / PHYS.T0, PHYS.g / (PHYS.lapse * PHYS.R));
  } else {
    T = T_TROPO;
    p = P_TROPO * Math.exp((-PHYS.g * (h - TROPOPAUSE_M)) / (PHYS.R * T_TROPO));
  }
  const rho = p / (PHYS.R * T);
  const a = Math.sqrt(PHYS.gammaAir * PHYS.R * T);
  return { rho, a, p, T };
}

export function mach(vTAS: number, altitudeM: number): number {
  return vTAS / isa(altitudeM).a;
}

// Calibrated airspeed from true airspeed, with compressibility (subsonic
// pitot formula): the speed the airspeed indicator shows.
export function tasToCas(vTAS: number, altitudeM: number): number {
  const { p, a } = isa(altitudeM);
  const m = vTAS / a;
  const qc = p * (Math.pow(1 + 0.2 * m * m, 3.5) - 1);
  return A0 * Math.sqrt(5 * (Math.pow(qc / PHYS.p0 + 1, 2 / 7) - 1));
}

export function casToTas(vCAS: number, altitudeM: number): number {
  const { p, a } = isa(altitudeM);
  const qc =
    PHYS.p0 * (Math.pow(1 + 0.2 * (vCAS / A0) * (vCAS / A0), 3.5) - 1);
  const m = Math.sqrt(5 * (Math.pow(qc / p + 1, 2 / 7) - 1));
  return m * a;
}
