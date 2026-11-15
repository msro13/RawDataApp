// What the flight game's A320 says and chimes, as its warning computers do:
// the FWC's automatic callouts (radio height, RETARD, the minimum, PITCH
// PITCH), the L/G GEAR NOT DOWN and OVER SPEED repetitive chime, the EGPWS
// voice alerts of modes 1 (SINK RATE, PULL UP), 4 (TOO LOW GEAR) and 5
// (GLIDESLOPE), and the low-energy SPEED SPEED SPEED. Stepped with the
// flight model; the game plays what it returns and the headless tests check
// the sequence.
//
// The callouts follow the FlyByWire A32NX's FWC (FwsAutoCallouts.ts): the
// Airbus basic pin programming, each height's window and confirmation, the
// inhibitions (climbing or on the ground, a minimum callout, an EGPWS alert,
// low energy), and in a manual landing "TWENTY, RETARD" at 20 ft, then
// RETARD repeating while the thrust levers are above idle, which holds back
// TEN and FIVE.
import { MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { computeILSAndBird, defaultILS, type RunwayILS } from "../world/ils";
import { ilsAntennaUpM, radioHeightFt } from "./gear";
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";
import { verticalSpeed } from "./kinematics";
import { gearNotDown, overspeedWarning } from "./warnings";

// Radio height callouts, ft: the Airbus basic configuration (A32NX
// A32NX_DEFAULT_RADIO_AUTO_CALL_OUTS); 2500 is said "two thousand five
// hundred". 20 is said with RETARD in a manual landing.
export const HEIGHT_CALLOUTS = [2500, 1000, 400, 50, 40, 30, 20, 10, 5] as const;
export type HeightCallout = (typeof HEIGHT_CALLOUTS)[number];

// The decision height the game's approach is flown to (CAT I ILS).
export const GAME_DH_FT = 200;

type Callout = `${HeightCallout}` | "20 RETARD" | "RETARD" | "HUNDRED ABOVE" | "MINIMUM" | "PITCH PITCH";
type Alert = "SINK RATE" | "PULL UP" | "TOO LOW GEAR" | "GLIDESLOPE" | "SPEED SPEED SPEED";
export type Phrase = Callout | Alert;
// soft: said at reduced volume (the GLIDESLOPE soft alert).
export type Say = { phrase: Phrase; soft?: boolean };

export type AuralState = {
  raFt: number | null; // at the last step; null before the first (or no data)
  raFilt: number; // the radio height low-pass filtered (10 s), for its trend
  risingS: number; // s the filtered height has been rising
  gpwsS: number; // s since an EGPWS alert was last on (FWC inhibition, 2 s)
  // 2500 and 1000: armed once above 3,000 and 1,100 ft, until below the
  // height; said once while armed, after 0.2 s in the window.
  armed: { 2500: boolean; 1000: boolean };
  said: { 2500: boolean; 1000: boolean };
  inWindowS: { 2500: number; 1000: number };
  // The other heights: said entering their window, not again within their
  // interval. `active` is last step's window-and-not-inhibited.
  active: Partial<Record<HeightCallout | "DH+100" | "DH", boolean>>;
  quietS: Partial<Record<HeightCallout | "DH+100" | "DH", number>>;
  below20S: number; // s below 20 ft (RETARD confirmation)
  pitchArmed: boolean;
  next: Partial<Record<Alert | "RETARD", number>>; // s until each repeating phrase may be said again
  overspeed: boolean;
};

export const AURAL_INIT: AuralState = {
  raFt: null,
  raFilt: 0,
  risingS: 0,
  gpwsS: Infinity,
  armed: { 2500: false, 1000: false },
  said: { 2500: false, 1000: false },
  inWindowS: { 2500: 0, 1000: 0 },
  active: {},
  quietS: {},
  below20S: 0,
  pitchArmed: true,
  next: {},
  overspeed: false,
};

export type AuralOut = {
  state: AuralState;
  say: Say[]; // phrases to start now
  crc: boolean; // continuous repetitive chime (L/G GEAR NOT DOWN)
  overspeed: boolean; // the OVER SPEED warning's repetitive chime (VMO/MMO, VLE, VFE)
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (x: number, x0: number, x1: number, y0: number, y1: number) =>
  y0 + ((clamp(x, Math.min(x0, x1), Math.max(x0, x1)) - x0) * (y1 - y0)) / (x1 - x0);

// Mode 1, excessive descent rate: sink rate (ft/min) against radio height,
// from 10 to 2,450 ft. Approximately the Honeywell EGPWS envelopes.
const sinkRateLimit = (ra: number) => lerp(ra, 10, 2450, 964, 5007);
const pullUpLimit = (ra: number) =>
  ra < 284 ? lerp(ra, 10, 284, 1710, 2775) : lerp(ra, 284, 2450, 2775, 7125);

const GS_DOT_DEG = 0.35; // glideslope: 2 dots = 0.7°

// The windows the FWC says each height in: [from, to) ft, and the interval
// before it may be said again (its monostable).
const WINDOWS: Record<Exclude<HeightCallout, 2500 | 1000>, [number, number, number]> = {
  400: [400, 410, 5],
  50: [50, 53, 2],
  40: [40, 42, 2],
  30: [30, 32, 2],
  20: [20, 22, 2],
  10: [10, 12, 2],
  5: [5, 6, 2],
};
const ARMING: Record<2500 | 1000, { high: number; window: number }> = {
  2500: { high: 3000, window: 30 },
  1000: { high: 1100, window: 20 },
};
const PITCH_PITCH_DEG = 10; // A320 (FCOM PRO-NOR-SOP-19 p.565)

export function auralStep(
  p: AircraftProfile,
  s: AircraftState,
  a: AuralState,
  dt: number,
  ils: RunwayILS = defaultILS,
  dhFt: number = GAME_DH_FT
): AuralOut {
  const ra = radioHeightFt(p, s, ils.thresholdElevation_m);
  if (s.crashed) return { state: { ...a, raFt: ra, next: {}, overspeed: false }, say: [], crc: false, overspeed: false };
  const say: Say[] = [];
  const first = a.raFt === null;
  const h = ra ?? 8192;

  const airborne = !s.onGround;
  const vsFpm = verticalSpeed(s) * MS_TO_FPM;
  const casKt = tasToCas(s.vTAS, -s.z) * MS_TO_KT;

  // --- EGPWS, one alert at a time by priority ---
  // Mode 1: sinking too fast for the height. Mode 4A: gear not down and
  // locked below 500 ft, slow and not climbing. Mode 5: gear down, 1,000
  // to 30 ft, more than 1.3 dots below the glideslope (soft, faster as it
  // grows); below 300 ft past 2 dots it is a hard alert at full volume.
  const mode1 = airborne && h >= 10 && h <= 2450;
  const pullUp = mode1 && -vsFpm > pullUpLimit(h);
  const sinkRate = mode1 && !pullUp && -vsFpm > sinkRateLimit(h);
  const tooLowGear = airborne && h < 500 && s.gearPos < 1 && casKt < 190 && vsFpm <= 0;
  const loc = computeILSAndBird(s, ils, ils.runwayCourseRad * R2D, ilsAntennaUpM(p, s));
  const gsDots = loc.gsDeg / GS_DOT_DEG; // positive below the glideslope
  const mode5 = airborne && s.gearDown && loc.gsValid && Math.abs(loc.locDeg) < 2.5 && h >= 30 && h <= 1000;
  const hard = mode5 && h < 300 && gsDots > 2;
  const egpws = pullUp ? "PULL UP" : sinkRate ? "SINK RATE" : tooLowGear ? "TOO LOW GEAR" : mode5 && gsDots > 1.3 ? "GLIDESLOPE" : null;
  const gpwsS = egpws ? 0 : a.gpwsS + dt;
  const gpwsActive = gpwsS < 2;

  // --- The FWC's inhibitions ---
  // The height's trend through a 10 s low-pass filter: rising (climbing)
  // or within 3 ft of the ground inhibits the height callouts; rising for
  // 0.3 s, RETARD too. Low energy (SPEED SPEED SPEED) or no radio height
  // inhibits them all; so do the engines running on the ground.
  const raFilt = first ? h : a.raFilt + ((h - a.raFilt) * dt) / (10 + dt);
  const rising = !first && raFilt > a.raFilt;
  const risingS = rising ? a.risingS + dt : 0;
  const notDecreasing = risingS >= 0.3;
  const nearGround = h <= 3;
  const lowEnergy = airborne && s.lowEnergy;
  const autoInhibit = ra === null || lowEnergy || (s.onGround && !s.landed);
  const goAround = s.thrustCmd >= p.leverMct;
  const leversIdle = s.thrustCmd <= p.idleLeverMax; // reverse counts as idle

  // The minimum: HUNDRED ABOVE and MINIMUM on the radio height against the
  // DH, a little early so they are said on time (A32NX: DH + 115 and
  // DH + 15 for a DH of 90 ft or more, DH + 105 and DH + 5 below).
  const dhInhibit = ra === null || autoInhibit || dhFt <= 3;
  const early = dhFt < 90 ? [105, 5] : [115, 15];
  const minimumWindows = {
    "DH+100": h <= dhFt + early[0],
    DH: h < dhFt + early[1],
  };

  const active: AuralState["active"] = {};
  const quietS: AuralState["quietS"] = {};
  for (const [k, v] of Object.entries(a.quietS)) if (v! - dt > 0) quietS[k as keyof typeof quietS] = v! - dt;
  // Said entering the window (a rising edge of window-and-not-inhibited),
  // not again within the interval; at the first step nothing is "entered".
  const edge = (key: keyof AuralState["active"], on: boolean, intervalS: number) => {
    active[key] = on;
    const fire = on && !first && !a.active[key] && !(quietS[key] ?? 0);
    if (fire) quietS[key] = intervalS;
    return fire;
  };
  let minimumSaid = false;
  if (edge("DH+100", minimumWindows["DH+100"] && !dhInhibit && airborne, 3)) {
    say.push({ phrase: "HUNDRED ABOVE" });
    minimumSaid = true;
  }
  if (edge("DH", minimumWindows.DH && !dhInhibit && airborne, 3)) {
    say.push({ phrase: "MINIMUM" });
    minimumSaid = true;
  }
  const minimumGenerated = minimumSaid || !!quietS["DH+100"] || !!quietS.DH;
  const inhibit1 = nearGround || rising || minimumGenerated || gpwsActive;
  const inhibit2 = nearGround || rising || minimumGenerated;
  const inhibit3 = nearGround || notDecreasing || minimumGenerated;

  // 2500 and 1000: armed once above their high mark, said once in their
  // window after 0.2 s; going back above the mark re-arms them. A game
  // started above the height counts as having come down from above.
  const armed = { ...a.armed };
  const said = { ...a.said };
  const inWindowS = { ...a.inWindowS };
  for (const ft of [2500, 1000] as const) {
    const { high, window } = ARMING[ft];
    if (h >= high || (first && h > ft)) {
      if (!armed[ft]) said[ft] = false;
      armed[ft] = true;
    } else if (h <= ft) {
      armed[ft] = false;
    }
    inWindowS[ft] = h >= ft && h < ft + window ? inWindowS[ft] + dt : 0;
    const inhibited = ft === 2500 ? gpwsActive : inhibit1;
    if (armed[ft] && !said[ft] && inWindowS[ft] >= 0.2 && !inhibited && !autoInhibit) {
      said[ft] = true;
      say.push({ phrase: `${ft}` });
    }
  }

  // RETARD (manual landing): below 20 ft (for 0.1 s) with the thrust levers
  // above idle, on the approach or the landing roll; not in a go-around
  // (levers at FLX/MCT or TOGA) nor while climbing.
  const below20S = h < 22 && h >= -5 ? a.below20S + dt : 0;
  const landing = airborne || s.landed;
  const retardInhibit = ra === null || lowEnergy || goAround || notDecreasing;
  const retardHolds = landing && !leversIdle && below20S >= 0.1;

  const inWindow = (ft: keyof typeof WINDOWS) => h >= WINDOWS[ft][0] && h < WINDOWS[ft][1];
  const callout = (ft: keyof typeof WINDOWS, inhibited: boolean, phrase: Callout = `${ft}`) => {
    if (edge(ft, inWindow(ft) && !inhibited && !autoInhibit, WINDOWS[ft][2])) say.push({ phrase });
  };
  callout(400, inhibit1);
  callout(50, inhibit1);
  callout(40, inhibit2);
  callout(30, inhibit2);
  // In a go-around (levers at FLX/MCT or TOGA) there is nothing to retard:
  // TWENTY alone, and TEN and FIVE held back as the levers are not at idle.
  callout(20, inhibit2, goAround ? "20" : "20 RETARD");
  callout(10, inhibit3 || (landing && !leversIdle));
  callout(5, inhibit3 || (landing && !leversIdle));

  // PITCH PITCH: the pitch at 10° in the flare (below 50 ft) or on the
  // landing roll, once each time.
  const pitchHigh = s.theta * R2D >= PITCH_PITCH_DEG && ((airborne && h < 50) || (s.onGround && s.landed));
  const pitchArmed = pitchHigh ? false : s.theta * R2D < PITCH_PITCH_DEG - 0.5 || a.pitchArmed;
  if (pitchHigh && a.pitchArmed && !gpwsActive) say.push({ phrase: "PITCH PITCH" });

  // Alerts that repeat while their condition holds, the first time at once.
  // The countdown to the next repeat runs on after the condition clears,
  // until it ends: a condition that flickers (low energy in gusts) repeats
  // at its interval instead of starting again each time it comes back.
  const next: AuralState["next"] = {};
  const repeat = (phrase: Alert | "RETARD", on: boolean, everyS: number, soft = false) => {
    const left = (a.next[phrase] ?? 0) - dt;
    if (!on) {
      if (left > 0) next[phrase] = left;
    } else if (left <= 0) {
      say.push(soft ? { phrase, soft } : { phrase });
      next[phrase] = everyS;
    } else {
      next[phrase] = Math.min(left, everyS);
    }
  };
  repeat("PULL UP", egpws === "PULL UP", 1);
  repeat("SINK RATE", egpws === "SINK RATE", 2);
  repeat("TOO LOW GEAR", egpws === "TOO LOW GEAR", 2);
  repeat("GLIDESLOPE", egpws === "GLIDESLOPE", hard ? 1 : lerp(gsDots, 1.3, 2.5, 3, 1), !hard);
  repeat("SPEED SPEED SPEED", lowEnergy && !gpwsActive, 5);
  // After "TWENTY, RETARD", RETARD every 1.1 s (A32NX: 0.72 s and a 0.4 s
  // pause) until the levers reach idle.
  const twentyJustSaid = say.some((x) => x.phrase === "20 RETARD");
  if (twentyJustSaid) next.RETARD = 1.4;
  else repeat("RETARD", retardHolds && !retardInhibit, 1.1);

  const overspeed = overspeedWarning(p, s, a.overspeed) !== null;

  return {
    state: {
      raFt: ra,
      raFilt,
      risingS,
      gpwsS,
      armed,
      said,
      inWindowS,
      active,
      quietS,
      below20S,
      pitchArmed,
      next,
      overspeed,
    },
    say,
    crc: gearNotDown(p, s, h),
    overspeed,
  };
}
