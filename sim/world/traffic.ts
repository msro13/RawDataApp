// Other traffic and the TCAS that watches it, for the flight game's TCAS
// drill (sim/failures/tcas.ts): one intruder flying a straight line, and a
// TCAS II that gives the traffic advisory (TA), the resolution advisory
// (RA) with its vertical speed sectors, and "CLEAR OF CONFLICT".
//
// The FCOM and QRH give the crew's side (docs/extracts/abnormal/
// memory-items.md, TCAS WARNINGS): RAs are inhibited below 900 ft (as
// printed), the PF flies the VSI's green sector. The logic below is the
// game's estimate of TCAS II version 7.1 as the FAA's "Introduction to TCAS
// II" publishes it: sensitivity levels by height, the modified tau
// (range over closure, with a distance modifier DMOD), the altitude
// thresholds (ZTHR) and the vertical separation an RA aims for (ALIM).
// Only the parts this drill meets are modelled: one intruder, a CLIMB or
// DESCEND corrective RA, no strengthening and no reversal.
import { M_TO_FT, MS_TO_FPM, NM_TO_M } from "../units";

// An aircraft flying a straight line at a steady speed: north and east of
// the game's origin (m), its altitude (m above the sea, the game's frame),
// and its velocity (m/s north, east, up).
export type Intruder = { x: number; y: number; altM: number; vn: number; ve: number; vu: number };

export const intruderStep = (i: Intruder, dt: number): Intruder => ({
  ...i,
  x: i.x + i.vn * dt,
  y: i.y + i.ve * dt,
  altM: i.altM + i.vu * dt,
});

// Where the intruder is from the aircraft, as the TCAS measures it: the
// range (horizontal, m), its rate (m/s, negative closing), the relative
// altitude (intruder above: positive, ft) and its rate (fpm), and the true
// bearing (deg).
export type TrafficGeometry = {
  rangeM: number;
  rangeRateMs: number;
  relAltFt: number;
  relAltRateFpm: number;
  brgDeg: number;
  intruderVsFpm: number;
};

export type Own = { x: number; y: number; altM: number; vn: number; ve: number; vu: number };

export function trafficGeometry(own: Own, i: Intruder): TrafficGeometry {
  const dn = i.x - own.x;
  const de = i.y - own.y;
  const r = Math.hypot(dn, de);
  const rvn = i.vn - own.vn;
  const rve = i.ve - own.ve;
  const rangeRateMs = r > 1e-6 ? (dn * rvn + de * rve) / r : -Math.hypot(rvn, rve);
  return {
    rangeM: r,
    rangeRateMs,
    relAltFt: (i.altM - own.altM) * M_TO_FT,
    relAltRateFpm: (i.vu - own.vu) * MS_TO_FPM,
    brgDeg: ((Math.atan2(de, dn) * 180) / Math.PI + 360) % 360,
    intruderVsFpm: i.vu * MS_TO_FPM,
  };
}

// TCAS II 7.1's sensitivity levels at the heights the drill flies: below
// 1,000 ft AGL TA ONLY (SL2; 900 ft descending, 1,100 ft climbing, the
// QRH's "RAs are inhibited below 900 ft"), then SL3 to 2,350 ft AGL and SL4
// above. Tau in s, DMOD in NM, ZTHR and ALIM in ft.
export type SensitivityLevel = {
  sl: 2 | 3 | 4;
  taTauS: number;
  raTauS: number | null;
  taDmodNm: number;
  raDmodNm: number;
  taZthrFt: number;
  raZthrFt: number;
  alimFt: number;
};
const SL2: SensitivityLevel = { sl: 2, taTauS: 20, raTauS: null, taDmodNm: 0.3, raDmodNm: 0, taZthrFt: 850, raZthrFt: 0, alimFt: 0 };
const SL3: SensitivityLevel = { sl: 3, taTauS: 25, raTauS: 15, taDmodNm: 0.33, raDmodNm: 0.2, taZthrFt: 850, raZthrFt: 600, alimFt: 300 };
const SL4: SensitivityLevel = { sl: 4, taTauS: 30, raTauS: 20, taDmodNm: 0.48, raDmodNm: 0.35, taZthrFt: 850, raZthrFt: 600, alimFt: 350 };
export const RA_INHIBIT_FT = 900; // descending (the QRH's figure)
const RA_INHIBIT_CLIMBING_FT = 1100;
const SL4_FROM_FT = 2350;
// DESCEND RAs are inhibited below this height (TCAS II 7.1).
export const DESCEND_INHIBIT_FT = 1100;

export function sensitivityLevel(raFt: number, climbing: boolean): SensitivityLevel {
  if (raFt < (climbing ? RA_INHIBIT_CLIMBING_FT : RA_INHIBIT_FT)) return SL2;
  return raFt < SL4_FROM_FT ? SL3 : SL4;
}

// The modified tau: the time to the closest point, shortened by DMOD so a
// slow closure inside DMOD still counts (Infinity when not closing).
export function modifiedTauS(g: TrafficGeometry, dmodNm: number): number {
  const dmod = dmodNm * NM_TO_M;
  if (g.rangeM <= dmod) return 0;
  if (g.rangeRateMs >= 0) return Infinity;
  return (g.rangeM * g.rangeM - dmod * dmod) / (g.rangeM * -g.rangeRateMs);
}

// The vertical test: inside ZTHR now, or closing in altitude within tau.
function verticalThreat(g: TrafficGeometry, zthrFt: number, tauS: number): boolean {
  if (Math.abs(g.relAltFt) <= zthrFt) return true;
  const closing = g.relAltFt * g.relAltRateFpm < 0;
  return closing && (Math.abs(g.relAltFt) / Math.abs(g.relAltRateFpm)) * 60 <= tauS;
}

// The traffic's symbol on the ND: RA red square, TA amber circle,
// proximate white filled diamond (within 6 NM and 1,200 ft), other white
// open diamond (FCOM DSC-34-80; the drill's estimate of the thresholds).
export type TrafficLevel = "RA" | "TA" | "PROX" | "OTHER";
const PROX_NM = 6;
const PROX_FT = 1200;

export type RaSense = "CLIMB" | "DESCEND";
// The VSI's sectors for an RA, fpm: fly in the green, out of the red.
// "CLIMB, CLIMB": green 1,500 to 2,000 fpm up, red below 1,500; "DESCEND,
// DESCEND" the same downwards (TCAS II 7.1; FCTM SI-060 p.332).
export type RaSectors = { red: [number, number]; green: [number, number] };
export const RA_VS_FPM = 1500;
export const RA_GREEN_TOP_FPM = 2000;
const VSI_END_FPM = 6000;
export function raSectors(sense: RaSense): RaSectors {
  return sense === "CLIMB"
    ? { red: [-VSI_END_FPM, RA_VS_FPM], green: [RA_VS_FPM, RA_GREEN_TOP_FPM] }
    : { red: [-RA_VS_FPM, VSI_END_FPM], green: [-RA_GREEN_TOP_FPM, -RA_VS_FPM] };
}
export const inGreen = (s: RaSectors, vsFpm: number) => vsFpm >= s.green[0] && vsFpm <= s.green[1];
export const inRed = (s: RaSectors, vsFpm: number) => vsFpm > s.red[0] && vsFpm < s.red[1];

// After "CLEAR OF CONFLICT" the symbol stays amber this long (estimate).
const TA_AFTER_CLEAR_S = 6;

export type Tcas = {
  ta: boolean; // a TA is on
  ra: RaSense | null; // the RA's sense while it is on
  raEver: boolean;
  clearT: number | null; // when "CLEAR OF CONFLICT" came
};
export const TCAS_INIT: Tcas = { ta: false, ra: null, raEver: false, clearT: null };

export type TcasInput = { t: number; raFt: number; climbing: boolean; airborne: boolean };
export type TcasOut = {
  state: Tcas;
  level: TrafficLevel;
  taOnset: boolean;
  raOnset: RaSense | null;
  clearOnset: boolean;
  sectors: RaSectors | null;
};

export function tcasStep(tc: Tcas, g: TrafficGeometry, i: TcasInput): TcasOut {
  const sl = sensitivityLevel(i.raFt, i.climbing);
  let { ta, ra, raEver, clearT } = tc;
  let taOnset = false;
  let raOnset: RaSense | null = null;
  let clearOnset = false;
  const closing = g.rangeRateMs < 0;
  // The RA: once only in this drill, above the inhibition height, and
  // ending as the range opens.
  if (ra === null && !raEver && i.airborne && sl.raTauS !== null) {
    const tau = modifiedTauS(g, sl.raDmodNm);
    if (tau <= sl.raTauS && verticalThreat(g, sl.raZthrFt, sl.raTauS)) {
      // The sense that keeps the aircraft on its side of the intruder (no
      // crossing), CLIMB when DESCEND is inhibited.
      ra = g.relAltFt <= 0 || i.raFt < DESCEND_INHIBIT_FT ? "CLIMB" : "DESCEND";
      raEver = true;
      raOnset = ra;
      ta = true;
    }
  } else if (ra !== null && !closing) {
    ra = null;
    clearT = i.t;
    clearOnset = true;
  }
  // The TA: from its tau (an RA is also a TA), until the range opens.
  if (!ta && i.airborne && clearT === null) {
    const tau = modifiedTauS(g, sl.taDmodNm);
    if (tau <= sl.taTauS && verticalThreat(g, sl.taZthrFt, sl.taTauS)) {
      ta = true;
      taOnset = true;
    }
  } else if (ta && ra === null && !closing && (clearT === null || i.t - clearT >= TA_AFTER_CLEAR_S)) {
    ta = false;
  }
  const level: TrafficLevel =
    ra !== null
      ? "RA"
      : ta
        ? "TA"
        : g.rangeM <= PROX_NM * NM_TO_M && Math.abs(g.relAltFt) <= PROX_FT
          ? "PROX"
          : "OTHER";
  return {
    state: { ta, ra, raEver, clearT },
    level,
    taOnset,
    raOnset,
    clearOnset,
    sectors: ra ? raSectors(ra) : null,
  };
}

// The ND's traffic symbol: where it is, its altitude relative to the
// aircraft in hundreds of feet ("+05"), and an arrow when it climbs or
// descends at 500 fpm or more.
export type TrafficPlot = {
  brgDeg: number;
  distNm: number;
  relAltHundreds: number;
  arrow: "UP" | "DOWN" | null;
  level: TrafficLevel;
};
export function trafficPlot(g: TrafficGeometry, level: TrafficLevel): TrafficPlot {
  return {
    brgDeg: g.brgDeg,
    distNm: g.rangeM / NM_TO_M,
    relAltHundreds: Math.round(g.relAltFt / 100),
    arrow: g.intruderVsFpm >= 500 ? "UP" : g.intruderVsFpm <= -500 ? "DOWN" : null,
    level,
  };
}
