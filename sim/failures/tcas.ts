// The TCAS drill as it runs (decided 18 Nov 2026, the user: batch 2 of the
// memory-item failures): the intruder put on a line that meets the
// aircraft on the final, the TCAS's TA and RA (sim/world/traffic.ts), and
// the figures the debrief scores (assess.ts). Pure; engine.ts steps it.
import type { RunwayILS } from "../world/ils";
import { D2R, FT_TO_M, KT_TO_MS, MS_TO_FPM, NM_TO_M } from "../units";
import {
  inGreen,
  inRed,
  intruderStep,
  TCAS_INIT,
  tcasStep,
  trafficGeometry,
  trafficPlot,
  type Intruder,
  type Own,
  type RaSectors,
  type RaSense,
  type Tcas,
  type TrafficLevel,
  type TrafficPlot,
} from "../world/traffic";
import type { TrafficPlan } from "./types";

// The intruder is put on its line once the aircraft is established on the
// localizer and the meeting point is this long ahead (estimate: the TA
// comes some 35 s later).
export const TCAS_LEAD_S = 60;
export const TCAS_LATEST_S = 15;
// Established: this close to the course and its track this close to it.
const ESTABLISHED_CROSS_M = 400;
const ESTABLISHED_TRACK_DEG = 15;
// The V/S counts as changed on the TA past this (no manoeuvre on a TA alone).
export const TA_MANOEUVRE_FPM = 500;
// After the RA, the red sector counts from this long (the FCTM's 5 s to
// the green).
export const GREEN_DUE_S = 5;
// Excessive: this far past the green's top (QRH: keep the V/S just outside
// the red and within the green).
export const EXCESS_FPM = 1000;
// A collision: closer than this horizontally and vertically (estimates: an
// A320's span and its height with a light aircraft's).
export const COLLIDE_M = 60;
export const COLLIDE_FT = 80;

export type TcasRun = {
  intruder: Intruder | null;
  tcas: Tcas;
  level: TrafficLevel | null;
  sectors: RaSectors | null;
  sense: RaSense | null;
  // Run times (s since the run began).
  taT: number | null;
  raT: number | null;
  clearT: number | null;
  // The TA: the V/S at it, the most it changed before the RA, TOGA set
  // before the RA (a manoeuvre on the TA).
  vsAtTaFpm: number;
  taDevFpm: number;
  togaBeforeRa: boolean;
  // At the RA and after it, s since the RA (0 when done before it).
  apSeen: boolean; // an AP engaged at some time before the RA
  apAtRa: boolean;
  fdsAtRa: boolean;
  apOffT: number | null;
  fdsOffT: number | null;
  greenT: number | null;
  redS: number;
  maxVsFpm: number; // in the RA's sense: the most up (CLIMB) or down
  togaT: number | null;
  alphaProtS: number;
  // The closest point: the least horizontal range and the vertical
  // separation there; a collision.
  minRangeM: number;
  sepAtCpaFt: number;
  collided: boolean;
};

export const TCAS_RUN_INIT: TcasRun = {
  intruder: null,
  tcas: TCAS_INIT,
  level: null,
  sectors: null,
  sense: null,
  taT: null,
  raT: null,
  clearT: null,
  vsAtTaFpm: 0,
  taDevFpm: 0,
  togaBeforeRa: false,
  apSeen: false,
  apAtRa: false,
  fdsAtRa: false,
  apOffT: null,
  fdsOffT: null,
  greenT: null,
  redS: 0,
  maxVsFpm: 0,
  togaT: null,
  alphaProtS: 0,
  minRangeM: Infinity,
  sepAtCpaFt: Infinity,
  collided: false,
};

// What the aircraft is doing, for the TCAS.
export type TcasView = {
  t: number;
  dt: number;
  x: number;
  y: number;
  altM: number; // above the sea
  vn: number; // over the ground, m/s
  ve: number;
  vu: number;
  trackRad: number;
  raFt: number;
  airborne: boolean;
  ap: boolean;
  fds: boolean; // either FD on
  toga: boolean;
  alphaProt: boolean;
  ils: RunwayILS;
};

export type TcasStepOut = {
  run: TcasRun;
  taOnset: boolean;
  raOnset: RaSense | null;
  clearOnset: boolean;
  plot: TrafficPlot | null;
};

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

// The intruder's line: it meets the aircraft on the final course cpaNm
// from the threshold, belowFt under the height the aircraft will have
// there (the glideslope's, or its present altitude if it is level below
// it), when the
// aircraft gets there at its present ground speed; null until the aircraft
// is established and the meeting point about TCAS_LEAD_S ahead.
export function placeIntruder(plan: TrafficPlan, v: TcasView): Intruder | null {
  if (!v.airborne) return null;
  const ils = v.ils;
  const c = ils.runwayCourseRad;
  const dx = ils.thresholdX_m - v.x;
  const dy = ils.thresholdY_m - v.y;
  const along = dx * Math.cos(c) + dy * Math.sin(c);
  const cross = -dx * Math.sin(c) + dy * Math.cos(c);
  const gs = Math.hypot(v.vn, v.ve);
  if (Math.abs(cross) > ESTABLISHED_CROSS_M || gs < 1) return null;
  if (Math.abs(wrap180((v.trackRad - c) / D2R)) > ESTABLISHED_TRACK_DEG) return null;
  const cpaM = plan.cpaNm * NM_TO_M;
  const T = (along - cpaM) / gs;
  // About TCAS_LEAD_S ahead; established later (a start with an intercept
  // close in), down to TCAS_LATEST_S (until 1 Dec 2026, half the lead: a
  // surprise could then never come).
  if (T > TCAS_LEAD_S || T < TCAS_LATEST_S) return null;
  const gsAltM = cpaM * Math.tan(ils.glidePathDeg * D2R) + ils.tch_m + ils.thresholdElevation_m;
  const altCpa = Math.min(v.altM, gsAltM) - plan.belowFt * FT_TO_M;
  const px = ils.thresholdX_m - Math.cos(c) * cpaM;
  const py = ils.thresholdY_m - Math.sin(c) * cpaM;
  // From the left of the course (seen inbound) it flies to the right.
  const trk = c + (plan.side === "L" ? 1 : -1) * plan.crossDeg * D2R;
  const spd = plan.speedKt * KT_TO_MS;
  const vu = (plan.vsFpm * FT_TO_M) / 60;
  const vn = Math.cos(trk) * spd;
  const ve = Math.sin(trk) * spd;
  return { x: px - vn * T, y: py - ve * T, altM: altCpa - vu * T, vn, ve, vu };
}

export function tcasRunStep(tr0: TcasRun, plan: TrafficPlan, v: TcasView): TcasStepOut {
  let tr: TcasRun = tr0;
  if (tr.intruder === null) {
    const i = placeIntruder(plan, v);
    if (i === null) return { run: tr, taOnset: false, raOnset: null, clearOnset: false, plot: null };
    tr = { ...tr, intruder: i };
  } else {
    tr = { ...tr, intruder: intruderStep(tr.intruder, v.dt) };
  }
  const own: Own = { x: v.x, y: v.y, altM: v.altM, vn: v.vn, ve: v.ve, vu: v.vu };
  const g = trafficGeometry(own, tr.intruder!);
  const vsFpm = v.vu * MS_TO_FPM;
  const o = tcasStep(tr.tcas, g, { t: v.t, raFt: v.raFt, climbing: vsFpm > 0, airborne: v.airborne });
  tr = { ...tr, tcas: o.state, level: o.level, sectors: o.sectors };
  if (o.taOnset || (o.raOnset && tr.taT === null)) tr = { ...tr, taT: v.t, vsAtTaFpm: vsFpm };
  if (o.raOnset) tr = { ...tr, raT: v.t, sense: o.raOnset, apAtRa: v.ap, fdsAtRa: v.fds };
  if (o.clearOnset) tr = { ...tr, clearT: v.t };
  // Between the TA and the RA: no manoeuvre on the TA alone.
  if (tr.raT === null && v.ap && !tr.apSeen) tr = { ...tr, apSeen: true };
  if (tr.taT !== null && tr.raT === null) {
    tr = {
      ...tr,
      taDevFpm: Math.max(tr.taDevFpm, Math.abs(vsFpm - tr.vsAtTaFpm)),
      togaBeforeRa: tr.togaBeforeRa || v.toga,
    };
  }
  // From the RA: AP and FDs off, the V/S to the green and out of the red,
  // TOGA (the go-around), until "CLEAR OF CONFLICT".
  if (tr.raT !== null && tr.sense !== null) {
    const since = v.t - tr.raT;
    const sectors = o.sectors;
    // Off since the RA, or before it (0); never engaged, it stays null
    // ("not engaged" on the debrief).
    if (tr.apOffT === null && !v.ap && (tr.apAtRa || tr.apSeen)) tr = { ...tr, apOffT: tr.apAtRa ? since : 0 };
    if (tr.fdsOffT === null && !v.fds) tr = { ...tr, fdsOffT: tr.fdsAtRa ? since : 0 };
    if (tr.togaT === null && v.toga) tr = { ...tr, togaT: since };
    if (sectors) {
      if (tr.greenT === null && (inGreen(sectors, vsFpm) || (tr.sense === "CLIMB" ? vsFpm > sectors.green[1] : vsFpm < sectors.green[0]))) {
        tr = { ...tr, greenT: since };
      }
      if (since >= GREEN_DUE_S && inRed(sectors, vsFpm)) tr = { ...tr, redS: tr.redS + v.dt };
      const signed = tr.sense === "CLIMB" ? vsFpm : -vsFpm;
      tr = { ...tr, maxVsFpm: Math.max(tr.maxVsFpm, signed) };
      if (v.alphaProt) tr = { ...tr, alphaProtS: tr.alphaProtS + v.dt };
    }
  }
  // The closest point, and a collision.
  if (g.rangeM < tr.minRangeM) tr = { ...tr, minRangeM: g.rangeM, sepAtCpaFt: Math.abs(g.relAltFt) };
  if (v.airborne && g.rangeM < COLLIDE_M && Math.abs(g.relAltFt) < COLLIDE_FT) tr = { ...tr, collided: true };
  return {
    run: tr,
    taOnset: tr.taT === v.t && tr0.taT === null,
    raOnset: o.raOnset,
    clearOnset: o.clearOnset,
    plot: trafficPlot(g, o.level),
  };
}

// The separation an RA aims for here (the drill meets it in SL3, below
// 2,350 ft: 300 ft).
export const ALIM_FT = 300;