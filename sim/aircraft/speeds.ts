// Characteristic speeds, in CAS knots, for the speed tape and the crew.
import { MS_TO_KT, PHYS } from "../units";
import { isa, tasToCas } from "../world/atmosphere";
import {
  aeroAt,
  aoaLimitsFor,
  confIndex,
  configAero,
  thresholdEas,
  vlsFactorFor,
} from "./aero";
import { FLAPS_LEVER_CONF, type AircraftProfile } from "./profile";
import type { AircraftState } from "./state";

// Aerodynamic stall: only reachable outside normal law, since α is limited
// to α_max below the stall.
export function isStalled(p: AircraftProfile, s: AircraftState): boolean {
  if (s.onGround) return false;
  const ae = aeroAt(p, s, s.vTAS / isa(-s.z).a);
  return s.alpha >= aoaLimitsFor(ae).alphaStall;
}

// The speed tape's speeds. VLS is the 1 g value for the weight; the α-prot
// and α-max speeds come from the current α (V·√(CL_now / CL_threshold),
// A320-derived), so they move with load factor.
export function speedTapeSpeeds(p: AircraftProfile, s: AircraftState) {
  const alt = -s.z;
  const { rho, a } = isa(alt);
  const ae = aeroAt(p, s, s.vTAS / a);
  const lim = aoaLimitsFor(ae);
  const toCasKt = (easMs: number) =>
    tasToCas(easMs / Math.sqrt(rho / PHYS.rho0), alt) * MS_TO_KT;
  const casKt = tasToCas(s.vTAS, alt) * MS_TO_KT;
  const clNow = (s.alpha - ae.alpha0) * ae.cla;
  const at = (cl: number) =>
    clNow > 0.05
      ? casKt * Math.sqrt(clNow / cl)
      : toCasKt(thresholdEas(p, s.mass, cl));
  return {
    vlsKt: toCasKt(thresholdEas(p, s.mass, lim.clStall) * vlsFactorFor(p, s, ae)),
    vAlphaProtKt: at(lim.clProt),
    vAlphaMaxKt: at(lim.clMax),
    vmaxKt: p.vmoKt,
  };
}

export type CharacteristicSpeeds = ReturnType<typeof speedTapeSpeeds> & {
  vs1gKt: number; // 1 g stall, current configuration
  greenDotKt: number; // best lift-to-drag ratio, clean
  sKt?: number; // minimum slat retraction speed
  fKt?: number; // minimum flap retraction speed
  vfeKt?: number; // placard of the current configuration
  vfeNextKt?: number; // placard of the next flaps lever position
  vleKt?: number; // gear extended
};

// Everything the A320 speed tape and the crew use. VMAX is the lowest of
// VMO, MMO, VFE and VLE.
export function characteristicSpeeds(
  p: AircraftProfile,
  s: AircraftState
): CharacteristicSpeeds {
  const alt = -s.z;
  const { rho, a } = isa(alt);
  const mach = s.vTAS / a;
  const toCasKt = (easMs: number) =>
    tasToCas(easMs / Math.sqrt(rho / PHYS.rho0), alt) * MS_TO_KT;
  const vs1g = (cl: number) => toCasKt(thresholdEas(p, s.mass, cl));
  const ae = aeroAt(p, s, mach);
  const tape = speedTapeSpeeds(p, s);
  const clean = configAero(p, 0, mach);
  const hl = p.highLift;
  const onePlusF = confIndex(p, "1+F");
  const nextConf = FLAPS_LEVER_CONF[s.flapsLever + 1];
  const nextIndex = nextConf ? confIndex(p, nextConf) : -1;

  const vfeKt = ae.vfeKt;
  const vleKt = p.gear && s.gearPos > 0 ? p.gear.vleKt : undefined;
  const mlCas = (m: number) => tasToCas(m * a, alt) * MS_TO_KT;
  let vmaxKt = Math.min(p.vmoKt, mlCas(p.mmo));
  if (vfeKt !== undefined) vmaxKt = Math.min(vmaxKt, vfeKt);
  if (p.gear && vleKt !== undefined) vmaxKt = Math.min(vmaxKt, vleKt, mlCas(p.gear.mle));

  return {
    ...tape,
    vmaxKt,
    vs1gKt: vs1g(ae.clStall),
    greenDotKt: vs1g(Math.sqrt(clean.CD0 / clean.k)),
    sKt: hl ? hl.sFactor * vs1g(clean.clStall) : undefined,
    fKt: hl && onePlusF > 0 ? hl.fFactor * vs1g(configAero(p, onePlusF, mach).clStall) : undefined,
    vfeKt,
    vfeNextKt: hl && nextIndex > 0 ? configAero(p, nextIndex, mach).vfeKt : undefined,
    vleKt,
  };
}
