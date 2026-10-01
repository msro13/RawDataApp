import { C } from "./state";

export type AtmosphereSample = {
  rho: number; // kg/m³
  a: number; // speed of sound, m/s
  p: number; // Pa
  T: number; // K
};

const TROPOPAUSE_M = 11_000;
const T_TROPO = C.T0 - C.lapse * TROPOPAUSE_M;
const P_TROPO =
  C.p0 * Math.pow(T_TROPO / C.T0, C.g / (C.lapse * C.R));
const A0 = Math.sqrt(C.gammaAir * C.R * C.T0); // sea-level speed of sound

export function isa(altitudeM: number): AtmosphereSample {
  const h = Math.max(0, altitudeM);
  let T: number;
  let p: number;
  if (h < TROPOPAUSE_M) {
    T = C.T0 - C.lapse * h;
    p = C.p0 * Math.pow(T / C.T0, C.g / (C.lapse * C.R));
  } else {
    T = T_TROPO;
    p = P_TROPO * Math.exp((-C.g * (h - TROPOPAUSE_M)) / (C.R * T_TROPO));
  }
  const rho = p / (C.R * T);
  const a = Math.sqrt(C.gammaAir * C.R * T);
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
  return A0 * Math.sqrt(5 * (Math.pow(qc / C.p0 + 1, 2 / 7) - 1));
}

export function casToTas(vCAS: number, altitudeM: number): number {
  const { p, a } = isa(altitudeM);
  const qc =
    C.p0 * (Math.pow(1 + 0.2 * (vCAS / A0) * (vCAS / A0), 3.5) - 1);
  const m = Math.sqrt(5 * (Math.pow(qc / p + 1, 2 / 7) - 1));
  return m * a;
}
