// UNRELIABLE SPEED INDICATION (FCOM PRO-ABN-34 p.303-307; QRH 34.01A
// p.71-73; FCTM AO-034 p.273-280), the user's choices of 8 Dec 2026: on
// radar vectors in cloud, descending in V/S on the AP with the A/THR in
// SPEED, CONF 1, the speedbrakes out, the captain's and the first
// officer's pitot probes ice up. Each reading drops within seconds (the
// inlet blocked, the drain bleeding the pressure off), then the drain
// freezes too and the pressure is trapped: the reading then follows the
// altitude, not the speed (higher climbing, lower descending: about 45 kt
// per 1,000 ft here). The standby probe (the standby airspeed and ADR 3)
// stays good. The player flies from their Profile's seat (the F/O's when
// none: the game's sidestick is the right seat's): their PFD shows their
// side's ADR, and their side's AP and FMGC fly on it, the A/THR adding
// thrust to its drop; once no two ADRs agree, the AP and the A/THR
// disconnect, the thrust locked where it was (THR LK) until the levers
// move, the flight controls in alternate law, and the captain's and the
// first officer's speeds apart give NAV IAS DISCREPANCY. The stall
// warning, on the angle of attack, stays true; the overspeed warning, on
// the player's side's speed, may be false (FCTM AO-034 p.276). Pure.
import { trimState } from "../aircraft/integrator";
import type { AircraftProfile } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameAutoflight, gameStartPlan, type GameStart } from "../headless/scenarios";
import { FT_TO_M, KT_TO_MS, MS_TO_FPM, MS_TO_KT, PHYS, R2D } from "../units";
import { casToTas, isa } from "../world/atmosphere";

// ---- Pitot pressure and the speed it reads ----

const A0 = Math.sqrt(PHYS.gammaAir * PHYS.R * PHYS.T0);

// The impact pressure for a calibrated airspeed (Pa), and the other way
// round: the subsonic pitot formula the ADRs use (sim/world/atmosphere.ts).
export function qcOfCas(casKt: number): number {
  const v = (Math.max(0, casKt) * KT_TO_MS) / A0;
  return PHYS.p0 * (Math.pow(1 + 0.2 * v * v, 3.5) - 1);
}
export function casOfQc(qc: number): number {
  if (qc <= 0) return 0;
  return A0 * Math.sqrt(5 * (Math.pow(qc / PHYS.p0 + 1, 2 / 7) - 1)) * MS_TO_KT;
}

// ---- The icing, drawn for each drill ----

// A probe's icing: from onsetS (run time) its reading falls dropKt below
// the speed over rampS, then its pressure is trapped.
export type PitotIcing = { onsetS: number; dropKt: number; rampS: number };
// The PF's side: 1 the captain's (PFD 1, ADR 1, AP1), 2 the first
// officer's (PFD 2, ADR 2, AP2).
export type Side = 1 | 2;
// The PF's side's probe and the PM's.
export type AirDataPlan = { pfSide: Side; pf: PitotIcing; pm: PitotIcing };

// The PF's side's probe ices this long into the run, its reading dropping
// this much; the PM's this long after it, further (estimates: the two
// readings stay more than 16 kt apart, as NAV IAS DISCREPANCY needs, and
// the PF's stays above VLS, so that its climb on the memory pitch brings
// the false OVERSPEED VFE after about 800 ft).
export const ICING_ONSET_S: [number, number] = [8, 14];
export const PF_DROP_KT: [number, number] = [20, 26];
export const PM_LAG_S: [number, number] = [1.2, 2.2];
export const PM_DROP_KT: [number, number] = [56, 64];
export const RAMP_S: [number, number] = [2, 2.6];

export function airDataPlanOf(r: () => number, pfSide: Side = 2): AirDataPlan {
  const between = ([lo, hi]: [number, number]) => lo + r() * (hi - lo);
  const onsetS = between(ICING_ONSET_S);
  return {
    pfSide,
    pf: { onsetS, dropKt: between(PF_DROP_KT), rampS: between(RAMP_S) },
    pm: { onsetS: onsetS + between(PM_LAG_S), dropKt: between(PM_DROP_KT), rampS: between(RAMP_S) },
  };
}

// The ADRs' speeds as [ADR 1, ADR 2, ADR 3] from the PF's side's, the
// PM's and the standby's.
export const adrsOf = (pfSide: Side, pfKt: number, pmKt: number, stbyKt: number): [number, number, number] =>
  pfSide === 1 ? [pfKt, pmKt, stbyKt] : [pmKt, pfKt, stbyKt];

// A probe as it is: its pressure trapped (Pa, total), or not yet.
export type ProbeState = { trappedPa: number | null };
export const PROBE_INIT: ProbeState = { trappedPa: null };

// The iced reading wanders a little (estimate): the needle is not frozen.
const WANDER_KT = 0.8;
const WANDER_RAD_S = 0.9;

const smoothstep = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

// A probe's reading this step: the speed until it ices, then falling, then
// the trapped pressure over the static (the altitude's).
export function probeStep(
  ice: PitotIcing,
  probe: ProbeState,
  t: number,
  casKt: number,
  staticPa: number,
  phase: number
): { probe: ProbeState; kt: number } {
  if (t < ice.onsetS) return { probe, kt: casKt };
  const wander = WANDER_KT * Math.sin(WANDER_RAD_S * (t - ice.onsetS) + phase);
  if (probe.trappedPa === null) {
    const u = (t - ice.onsetS) / ice.rampS;
    const kt = Math.max(0, casKt - ice.dropKt * smoothstep(u));
    if (u < 1) return { probe, kt: kt + wander * smoothstep(u) };
    return { probe: { trappedPa: staticPa + qcOfCas(kt) }, kt: kt + wander };
  }
  return { probe, kt: Math.max(0, casOfQc(probe.trappedPa - staticPa) + wander) };
}

// ---- The ADRs' monitoring ----

// Two ADRs agree within this (the flight controls' and the FMGCs' voting,
// and NAV IAS DISCREPANCY's captain-first officer comparison; an estimate,
// as is the time it must last).
export const ADR_AGREE_KT = 16;
export const ADR_CONFIRM_S = 1;

// No two of the three ADRs agree: they cannot be voted.
export function adrsSplit(kt: readonly [number, number, number]): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= ADR_AGREE_KT;
  return !near(kt[0], kt[1]) && !near(kt[0], kt[2]) && !near(kt[1], kt[2]);
}

// The speed an ADR's CAS gives as the true airspeed (the ND's TAS), at the
// altitude (the static ports are good).
export const adrTasKt = (casKt: number, altM: number) => casToTas(casKt * KT_TO_MS, altM) * MS_TO_KT;

// ---- The drill's start: vectors, descending ----

// 20 NM out on a 30° intercept from the right, at 7,000 ft and 220 kt
// selected, CONF 1, descending in V/S at 1,500 fpm to the FCU's 4,000 ft
// (cleared by ATC), the speedbrakes half out, in cloud (the setup's
// ceiling): icing conditions. The minimum sector altitude the debrief
// judges the level off against: the game's (an estimate; the sea round
// Malé).
export const SPEED_START: GameStart = { distNm: 20, angleDeg: 30, side: "R" };
export const SPEED_ALT_FT = 7000;
export const SPEED_CAS_KT = 220;
export const SPEED_VS_FPM = -1500;
export const SPEED_SET_ALT_FT = 4000;
export const SPEED_SPEEDBRAKE = 0.5;
export const SPEED_MSA_FT = 2500;

export function speedStartState(p: AircraftProfile = A320CEO_CFM56): AircraftState {
  const plan = gameStartPlan(SPEED_START);
  const altM = SPEED_ALT_FT * FT_TO_M;
  const tas = casToTas(SPEED_CAS_KT * KT_TO_MS, altM);
  const gammaDeg = Math.asin(SPEED_VS_FPM / MS_TO_FPM / tas) * R2D;
  const trimmed = trimState(p, {
    altFt: SPEED_ALT_FT,
    casKt: SPEED_CAS_KT,
    mass: p.initMass,
    gammaDeg,
    headingDeg: plan.headingDeg,
    conf: "1",
    gearDown: false,
  });
  return {
    ...plan.state,
    ...trimmed.state,
    x: plan.state.x,
    y: plan.state.y,
    flapsLever: 1,
    thrustCmd: p.leverCl,
    speedbrakeLever: SPEED_SPEEDBRAKE,
    speedbrakePos: SPEED_SPEEDBRAKE,
    spoilersArmed: false,
    gearDown: false,
  };
}

// The PF's side's AP (AP2 for the F/O) and both FDs in HDG and V/S, the
// A/THR active in SPEED on the selected 220 kt, the FCU's altitude 4,000
// ft.
export function speedAutoflight(pfSide: Side = 2): { af: AutoflightState; ctx: AutoflightContext } {
  const { af, ctx } = gameAutoflight(SPEED_START);
  const plan = gameStartPlan(SPEED_START);
  return {
    af: {
      ...af,
      fcu: {
        ...af.fcu,
        trkFpa: false,
        headingDeg: plan.headingDeg,
        vsFpm: SPEED_VS_FPM,
        altitudeFt: SPEED_SET_ALT_FT,
        speedManaged: false,
        speedKt: SPEED_CAS_KT,
      },
      ap1: pfSide === 1,
      ap2: pfSide === 2,
      fd1: true,
      fd2: true,
      athr: "ACTIVE",
      thrustMode: "SPEED",
      vertical: "V/S",
      lateral: "HDG",
      locArmed: false,
      gsArmed: false,
    },
    ctx,
  };
}

// The static pressure at the aircraft (Pa).
export const staticPa = (s: AircraftState) => isa(-s.z).p;

// ---- The level off for troubleshooting ----

// The QRH's pitch (°) and thrust (% N1) for the initial level off
// (PRO-ABN-34 p.305; QRH p.71), by configuration and weight: above 67 t,
// 67 to 57 t, below 57 t. CONF FULL is flown in CONF 3 (the memory items).
export type LevelOff = { conf: string; speed: string; pitchDeg: number; n1Pct: number };
const LEVEL_OFF_ROWS: Record<string, { speed: string; cols: [number, number][] }> = {
  "CONF 3": { speed: "F", cols: [[7.0, 62.4], [7.0, 58.4], [7.0, 53.0]] },
  "CONF 2": { speed: "F", cols: [[8.5, 62.3], [8.5, 58.3], [8.5, 53.0]] },
  "CONF 1+F": { speed: "S", cols: [[4.5, 61.3], [4.5, 57.2], [4.5, 52.3]] },
  "CONF 1": { speed: "S", cols: [[7.5, 60.2], [7.5, 55.8], [7.5, 51.0]] },
  CLEAN: { speed: "250 kt", cols: [[3.5, 64.7], [3.0, 62.3], [2.0, 60.3]] },
};
export function levelOffFor(s: AircraftState): LevelOff {
  const conf =
    s.flapsLever >= 3 ? "CONF 3" : s.flapsLever === 2 ? "CONF 2" : s.flapsLever === 1 ? (s.confPos > 1.5 ? "CONF 1+F" : "CONF 1") : "CLEAN";
  const row = LEVEL_OFF_ROWS[conf];
  const [pitchDeg, n1Pct] = row.cols[s.mass > 67_000 ? 0 : s.mass >= 57_000 ? 1 : 2];
  return { conf, speed: row.speed, pitchDeg, n1Pct };
}

// ---- What the cockpit shows ----

// The ADRs as the run leaves them after a step: the PF's side's on their
// PFD and ND (its trend the PFD's arrow), ADR 3 on the standby airspeed;
// alternate law, THR LK and NAV IAS DISCREPANCY.
export type AirDataOut = {
  adrKt: readonly [number, number, number]; // ADR 1, 2 and 3
  pfSide: Side;
  pfRateKtS: number; // the PF's side's speed trend
  altLaw: boolean;
  thrLk: boolean;
  discrepancy: boolean;
};
// The PF's PFD's speed.
export const pfKtOf = (o: Pick<AirDataOut, "adrKt" | "pfSide">) => o.adrKt[o.pfSide - 1];

// The E/WD's lines for them (general A320 knowledge for the titles and
// their order; NAV ADR DISAGREE's "IF SPD DISAGREE: ADR CHECK PROC ...
// APPLY" from PRO-ABN-34 p.279; THR LK's from the FCOM's thrust lock: "THR
// LEVERS ... MOVE"): the thrust lock first, its action due now, then the
// flight controls, then the ADRs. A title is amber, with its amber note
// ("(PROT LOST)"); a condition white; an action cyan, its value after the
// dots.
export type EcamLine = { text: string; value?: string; kind: "title" | "note" | "condition" | "action" };
export function airDataEcam(o: AirDataOut): EcamLine[] {
  const lines: EcamLine[] = [];
  if (o.thrLk) {
    lines.push({ text: "ENG THRUST LOCKED", kind: "title" });
    lines.push({ text: "-THR LEVERS", value: "MOVE", kind: "action" });
    lines.push({ text: "AUTO FLT A/THR OFF", kind: "title" });
  }
  if (o.altLaw) {
    lines.push({ text: "F/CTL ALTN LAW", kind: "title" });
    lines.push({ text: "(PROT LOST)", kind: "note" });
    lines.push({ text: "NAV ADR DISAGREE", kind: "title" });
    lines.push({ text: "IF SPD DISAGREE:", kind: "condition" });
    lines.push({ text: "-ADR CHECK PROC", value: "APPLY", kind: "action" });
  }
  if (o.discrepancy) lines.push({ text: "NAV IAS DISCREPANCY", kind: "title" });
  return lines;
}

// The amber cautions among them, for the warning computer (a new one: a
// single chime and MASTER CAUT).
export const airDataCautions = (o: AirDataOut): string[] =>
  airDataEcam(o)
    .filter((l) => l.kind === "title")
    .map((l) => l.text);
