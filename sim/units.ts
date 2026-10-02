// Physical constants and unit conversions shared by the whole simulation.
// Aircraft-specific values live in the aircraft profiles.

export const PHYS = {
  g: 9.80665,
  rho0: 1.225, // kg/m³, ISA sea level
  p0: 101325, // Pa
  T0: 288.15, // K
  lapse: 0.0065, // K/m, troposphere
  R: 287.05, // J/(kg·K), dry air
  gammaAir: 1.4,
};

export const D2R = Math.PI / 180;
export const R2D = 180 / Math.PI;
export const MS_TO_KT = 1.94384;
export const KT_TO_MS = 1 / MS_TO_KT;
export const M_TO_FT = 3.28084;
export const FT_TO_M = 1 / M_TO_FT;
export const MS_TO_FPM = 196.85;
export const NM_TO_M = 1852;
