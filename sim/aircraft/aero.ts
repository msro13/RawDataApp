// Aerodynamics by configuration. The slat/flap configurations form a ladder:
// row 0 is clean (the profile's top-level fields), rows 1… are the profile's
// high-lift configurations in extension order. In transit between two rows
// the coefficients are interpolated and the limits (VFE, VLS factor, load
// factor, pitch) are those of the more extended row.
import { PHYS } from "../units";
import type { AircraftProfile, ConfId, HighLiftConfig } from "./profile";
import { FLAPS_LEVER_CONF } from "./profile";
import type { AircraftState } from "./state";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type Aero = {
  cla: number; // lift slope, per rad
  alpha0: number; // zero-lift angle of attack, rad
  // CL thresholds: 1 g stall (VS1g), α-max, α-floor and α-prot.
  clStall: number;
  clMax: number;
  clFloor: number;
  clProt: number;
  CD0: number;
  k: number;
  vlsFactor: number;
  nzMin: number;
  nzMax: number;
  thetaMax: number;
  vfeKt?: number; // placard of the configuration; none when clean
};

// Clean lift-curve slope (per rad), rising with Mach.
export function liftSlope(p: AircraftProfile, mach: number): number {
  const t = clamp(
    (mach - p.CLalphaMachLow) / (p.CLalphaMachHigh - p.CLalphaMachLow),
    0,
    1
  );
  return p.CLalphaLow + t * (p.CLalphaHigh - p.CLalphaLow);
}

// Drag rise with Mach (ΔCD0), zero for profiles without a table.
export function waveDrag(p: AircraftProfile, mach: number): number {
  const t = p.waveDrag;
  if (!t || t.length === 0 || mach <= t[0][0]) return 0;
  for (let k = 1; k < t.length; k++) {
    if (mach <= t[k][0]) {
      const [m0, d0] = t[k - 1];
      const [m1, d1] = t[k];
      return d0 + ((mach - m0) / (m1 - m0)) * (d1 - d0);
    }
  }
  return t[t.length - 1][1];
}

export const ladderLength = (p: AircraftProfile) =>
  1 + (p.highLift?.configs.length ?? 0);

// Ladder index of a configuration, −1 if the profile does not have it.
export function confIndex(p: AircraftProfile, id: ConfId): number {
  if (id === "0") return 0;
  const k = p.highLift?.configs.findIndex((c) => c.id === id) ?? -1;
  return k < 0 ? -1 : k + 1;
}

export function confId(p: AircraftProfile, index: number): ConfId {
  const configs = p.highLift?.configs;
  if (!configs || index < 1) return "0";
  return configs[Math.min(index, configs.length) - 1].id;
}

// Flaps lever position that selects a configuration (1+F comes from lever 1).
export const flapsLeverFor = (id: ConfId) =>
  id === "1+F" ? 1 : FLAPS_LEVER_CONF.indexOf(id);

type Row = {
  cla: number;
  alpha0: number;
  CLmax: number;
  CD0: number;
  k: number;
  clProtFrac: number;
  clFloorFrac: number;
  vlsFactor: number;
  nzMin: number;
  nzMax: number;
  thetaMax: number;
  vfeKt?: number;
};

const cleanRow = (p: AircraftProfile, mach: number): Row => ({
  cla: liftSlope(p, mach),
  alpha0: p.alpha0,
  CLmax: p.CLmax,
  CD0: p.CD0,
  k: p.k,
  clProtFrac: p.clProtFrac,
  clFloorFrac: p.clFloorFrac,
  vlsFactor: p.vlsFactor,
  nzMin: p.nzMin,
  nzMax: p.nzMax,
  thetaMax: p.thetaMax,
});

const configRow = (c: HighLiftConfig): Row => ({
  cla: c.CLalpha,
  alpha0: c.alpha0,
  CLmax: c.CLmax,
  CD0: c.CD0,
  k: c.k,
  clProtFrac: c.clProtFrac,
  clFloorFrac: c.clFloorFrac,
  vlsFactor: c.vlsFactor,
  nzMin: c.nzMin,
  nzMax: c.nzMax,
  thetaMax: c.thetaMax,
  vfeKt: c.vfeKt,
});

const rowAt = (p: AircraftProfile, index: number, mach: number): Row =>
  index === 0 || !p.highLift
    ? cleanRow(p, mach)
    : configRow(p.highLift.configs[index - 1]);

// Aerodynamics of the slats and flaps at ladder position confPos.
export function configAero(p: AircraftProfile, confPos: number, mach: number): Aero {
  const pos = clamp(confPos, 0, ladderLength(p) - 1);
  const i = Math.floor(pos);
  const f = pos - i;
  const a = rowAt(p, i, mach);
  const b = f > 0 ? rowAt(p, i + 1, mach) : a;
  const lerp = (x: number, y: number) => x + (y - x) * f;
  const CLmax = lerp(a.CLmax, b.CLmax);
  const clMax = CLmax * p.clAlphaMaxFrac;
  return {
    cla: lerp(a.cla, b.cla),
    alpha0: lerp(a.alpha0, b.alpha0),
    clStall: CLmax,
    clMax,
    clFloor: clMax * lerp(a.clFloorFrac, b.clFloorFrac),
    clProt: clMax * lerp(a.clProtFrac, b.clProtFrac),
    CD0: lerp(a.CD0, b.CD0),
    k: lerp(a.k, b.k),
    vlsFactor: b.vlsFactor,
    nzMin: b.nzMin,
    nzMax: b.nzMax,
    thetaMax: b.thetaMax,
    // In transit the placard moves with the slats and flaps from one
    // configuration's to the next (VMO standing in for the clean
    // configuration's), so VMAX and the overspeed warning follow the
    // surfaces instead of jumping as they arrive (decided 15 Nov 2026, the
    // user; the FAC holds the more restrictive one until the surfaces
    // arrive).
    vfeKt: f > 0 ? lerp(a.vfeKt ?? p.vmoKt, b.vfeKt ?? p.vmoKt) : a.vfeKt,
  };
}

export type AeroConfig = Pick<AircraftState, "confPos" | "gearPos" | "speedbrakePos">;

// Aerodynamics of the whole aircraft in flight: the configuration plus gear,
// speedbrakes and drag rise. The speedbrakes also spoil lift, which moves the
// CL thresholds (and so VLS and the α-protection speeds) up.
export function aeroAt(p: AircraftProfile, c: AeroConfig, mach: number): Aero {
  const ae = configAero(p, c.confPos, mach);
  let CD0 = ae.CD0 + waveDrag(p, mach);
  if (p.gear) CD0 += p.gear.CD0 * c.gearPos;
  if (!p.speedbrake || c.speedbrakePos <= 0) return { ...ae, CD0 };
  const dCL = p.speedbrake.liftLossCL * c.speedbrakePos;
  return {
    ...ae,
    CD0: CD0 + p.speedbrake.CD0 * c.speedbrakePos,
    alpha0: ae.alpha0 + dCL / ae.cla,
    clStall: ae.clStall - dCL,
    clMax: ae.clMax - dCL,
    clFloor: ae.clFloor - dCL,
    clProt: ae.clProt - dCL,
  };
}

// Angle-of-attack thresholds. They are defined as CL fractions so the
// matching speeds follow weight and load factor as on the real aircraft.
export function aoaLimitsFor(ae: Aero) {
  const toAlpha = (cl: number) => ae.alpha0 + cl / ae.cla;
  return {
    clStall: ae.clStall,
    clMax: ae.clMax,
    clFloor: ae.clFloor,
    clProt: ae.clProt,
    alphaStall: toAlpha(ae.clStall),
    alphaMax: toAlpha(ae.clMax),
    alphaFloor: toAlpha(ae.clFloor),
    alphaProt: toAlpha(ae.clProt),
  };
}

// Thresholds of the clean configuration.
export const aoaLimits = (p: AircraftProfile, mach: number) =>
  aoaLimitsFor(configAero(p, 0, mach));

// VLS / VS1g: the take-off factor (also after a touch and go) until one
// step of flaps is retracted, otherwise the configuration's (FCOM
// PRO-SUP-10 p.799).
export const takeoffVls = (p: AircraftProfile, s: Pick<AircraftState, "takeoffConf" | "confPos">) =>
  !!p.highLift && s.takeoffConf && s.confPos > 0;
export const vlsFactorFor = (
  p: AircraftProfile,
  s: Pick<AircraftState, "takeoffConf" | "confPos">,
  ae: Aero
) => (p.highLift && takeoffVls(p, s) ? p.highLift.takeoffVlsFactor : ae.vlsFactor);

// 1 g speed (EAS, m/s) at which the aircraft flies at a given CL.
export function thresholdEas(p: AircraftProfile, mass: number, cl: number) {
  return Math.sqrt((2 * mass * PHYS.g) / (PHYS.rho0 * p.S * cl));
}
