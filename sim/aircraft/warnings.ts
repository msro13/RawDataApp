// ECAM warnings the flight game shows.
import { D2R, MS_TO_KT } from "../units";
import { isa, tasToCas } from "../world/atmosphere";
import { configAero } from "./aero";
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";

// Why a touchdown counted as a crash, by the integrator's rule (its
// touchdown): the gear not down and locked, the bank past the profile's
// limit (a wing strike), or else the sink rate (a hard landing).
export type CrashCause = "GEAR NOT DOWN" | "WING STRIKE" | "HARD LANDING";
export function crashCause(p: AircraftProfile, s: AircraftState): CrashCause {
  if (s.gearPos < 1) return "GEAR NOT DOWN";
  if (Math.abs(s.phi) > p.crashBankDeg * D2R) return "WING STRIKE";
  return "HARD LANDING";
}

// L/G GEAR NOT DOWN: the gear is not down and locked below 750 ft RA with
// the thrust levers at IDLE or the flaps lever in 3 or FULL. Simplified:
// both radio altimeters valid, both engines running.
export function gearNotDown(p: AircraftProfile, s: AircraftState, heightFt: number): boolean {
  return (
    !!p.gear &&
    !s.onGround &&
    !s.crashed &&
    s.gearPos < 1 &&
    heightFt < 750 &&
    (s.thrustCmd <= p.idleLeverMax || s.flapsLever >= 3)
  );
}

// OVER SPEED: the FWC's margins over the limits, the speed in knots and the
// Mach number. It stops 1 kt (0.002) lower, so it does not stutter at the
// threshold in gusts (estimate).
export const OVERSPEED_KT = 4;
export const OVERSPEED_MACH = 0.006;
const RESET_KT = 1;
const RESET_MACH = 0.002;

// The limit exceeded, as the ECAM names it: VMO/MMO; VLE with the gear not
// up and locked; VFE of the slats and flaps configuration.
export type OverspeedLimit = { limit: "VMO/MMO" | "VLE" | "VFE"; value: string; kt: number };

// The lowest limit the aircraft is over, or null. wasOn: the warning was on
// at the last step (it then stops only below the reset margin).
export function overspeedWarning(p: AircraftProfile, s: AircraftState, wasOn: boolean): OverspeedLimit | null {
  if (s.crashed) return null;
  const alt = -s.z;
  const casKt = tasToCas(s.vTAS, alt) * MS_TO_KT;
  const mach = s.vTAS / isa(alt).a;
  const kt = OVERSPEED_KT - (wasOn ? RESET_KT : 0);
  const m = OVERSPEED_MACH - (wasOn ? RESET_MACH : 0);
  const mach2 = (v: number) => `.${Math.round(v * 100)}`;
  const over: OverspeedLimit[] = [];
  const vfe = s.confPos > 0 ? configAero(p, s.confPos, mach).vfeKt : undefined;
  if (vfe !== undefined && casKt > vfe + kt) over.push({ limit: "VFE", value: `${Math.round(vfe)}`, kt: vfe });
  const g = p.gear;
  if (g && s.gearPos > 0 && (casKt > g.vleKt + kt || mach > g.mle + m)) {
    over.push({ limit: "VLE", value: `${g.vleKt}/${mach2(g.mle)}`, kt: g.vleKt });
  }
  if (casKt > p.vmoKt + kt || mach > p.mmo + m) {
    over.push({ limit: "VMO/MMO", value: `${p.vmoKt}/${mach2(p.mmo)}`, kt: p.vmoKt });
  }
  return over.reduce<OverspeedLimit | null>((low, o) => (low === null || o.kt < low.kt ? o : low), null);
}
