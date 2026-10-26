// What the flight game's A320 says and chimes, as its warning computers do:
// the FWC's automatic callouts (radio height, RETARD), the L/G GEAR NOT
// DOWN repetitive chime and the OVERSPEED warning, the EGPWS voice alerts of
// modes 1 (SINK RATE, PULL UP), 4 (TOO LOW GEAR) and 5 (GLIDESLOPE), and the
// low-energy SPEED SPEED SPEED. Stepped with the flight model; the game
// plays what it returns and the headless tests check the sequence.
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { computeILSAndBird, defaultILS, type RunwayILS } from "../world/ils";
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";
import { verticalSpeed } from "./kinematics";
import { gearNotDown } from "./warnings";

// Radio height callouts, ft. Operators choose them (pin programming); these
// are the game's.
export const HEIGHT_CALLOUTS = [2500, 1000, 500, 100, 50, 40, 30, 20, 10] as const;
export type HeightCallout = (typeof HEIGHT_CALLOUTS)[number];

type Alert = "RETARD" | "SINK RATE" | "PULL UP" | "TOO LOW GEAR" | "GLIDESLOPE" | "SPEED SPEED SPEED";
export type Phrase = `${HeightCallout}` | Alert;
// soft: said at reduced volume (the GLIDESLOPE soft alert).
export type Say = { phrase: Phrase; soft?: boolean };

export type AuralState = {
  raFt: number | null; // at the last step; null before the first
  called: readonly HeightCallout[]; // said on this descent; climbing above re-arms them
  retard: "OFF" | "ON" | "DONE";
  next: Partial<Record<Alert, number>>; // s until each alert said lately may be said again
  overspeed: boolean;
};

export const AURAL_INIT: AuralState = { raFt: null, called: [], retard: "OFF", next: {}, overspeed: false };

export type AuralOut = {
  state: AuralState;
  say: Say[]; // phrases to start now
  crc: boolean; // continuous repetitive chime (L/G GEAR NOT DOWN)
  overspeed: boolean; // the OVERSPEED warning's repetitive chime
};

// OVERSPEED: above VMO + 5 kt (the game's threshold); it stops 1 kt lower,
// so the chime does not stutter at the threshold.
export const OVERSPEED_ON_KT = 5;
const OVERSPEED_OFF_KT = 4;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (x: number, x0: number, x1: number, y0: number, y1: number) =>
  y0 + ((clamp(x, Math.min(x0, x1), Math.max(x0, x1)) - x0) * (y1 - y0)) / (x1 - x0);

// Mode 1, excessive descent rate: sink rate (ft/min) against radio height,
// from 10 to 2,450 ft. Approximately the Honeywell EGPWS envelopes.
const sinkRateLimit = (ra: number) => lerp(ra, 10, 2450, 964, 5007);
const pullUpLimit = (ra: number) =>
  ra < 284 ? lerp(ra, 10, 284, 1710, 2775) : lerp(ra, 284, 2450, 2775, 7125);

const GS_DOT_DEG = 0.35; // glideslope: 2 dots = 0.7°

export function auralStep(
  p: AircraftProfile,
  s: AircraftState,
  a: AuralState,
  dt: number,
  ils: RunwayILS = defaultILS
): AuralOut {
  const raFt = Math.max(0, (-s.z - ils.thresholdElevation_m) * M_TO_FT);
  if (s.crashed) return { state: { ...a, raFt, next: {}, overspeed: false }, say: [], crc: false, overspeed: false };
  const say: Say[] = [];
  const prev = a.raFt;

  // RETARD (manual landing): at 20 ft with the thrust levers above IDLE,
  // repeated until they are at IDLE; not with them at FLX/MCT or TOGA, a
  // go-around. Climbing above 50 ft re-arms it.
  const aboveIdle = s.thrustCmd > p.idleLeverMax;
  const goAround = s.thrustCmd >= p.leverMct;
  let retard = a.retard;
  if (retard === "OFF" && prev !== null && prev > 20 && raFt <= 20 && aboveIdle && !goAround) retard = "ON";
  if (retard === "ON" && (!aboveIdle || goAround)) retard = "DONE";
  if (retard !== "OFF" && raFt > 50) retard = "OFF";

  // Height callouts: once each when descending through it, the lowest if
  // several in one step. RETARD takes the place of those it coincides with.
  let called = a.called.filter((h) => raFt < h + Math.max(10, h * 0.1));
  if (prev !== null) {
    const crossed = HEIGHT_CALLOUTS.filter((h) => prev > h && raFt <= h && !called.includes(h));
    if (crossed.length > 0) {
      called = [...called, ...crossed];
      if (retard !== "ON") say.push({ phrase: `${crossed[crossed.length - 1]}` });
    }
  }

  // Alerts that repeat while their condition holds, the first time at once.
  // The countdown to the next repeat runs on after the condition clears,
  // until it ends: a condition that flickers (low energy in gusts) repeats
  // at its interval instead of starting again each time it comes back.
  const next: AuralState["next"] = {};
  const repeat = (phrase: Alert, active: boolean, everyS: number, soft = false) => {
    const left = (a.next[phrase] ?? 0) - dt;
    if (!active) {
      if (left > 0) next[phrase] = left;
    } else if (left <= 0) {
      say.push(soft ? { phrase, soft } : { phrase });
      next[phrase] = everyS;
    } else {
      next[phrase] = Math.min(left, everyS);
    }
  };

  const airborne = !s.onGround;
  const vsFpm = verticalSpeed(s) * MS_TO_FPM;
  const casKt = tasToCas(s.vTAS, -s.z) * MS_TO_KT;

  // EGPWS, one alert at a time by priority. Mode 1: sinking too fast for
  // the height. Mode 4A: gear not down and locked below 500 ft, slow and
  // not climbing. Mode 5: gear down, 1,000 to 30 ft, more than 1.3 dots
  // below the glideslope (soft, faster as it grows); below 300 ft past
  // 2 dots it is a hard alert at full volume.
  const mode1 = airborne && raFt >= 10 && raFt <= 2450;
  const pullUp = mode1 && -vsFpm > pullUpLimit(raFt);
  const sinkRate = mode1 && !pullUp && -vsFpm > sinkRateLimit(raFt);
  const tooLowGear = airborne && raFt < 500 && s.gearPos < 1 && casKt < 190 && vsFpm <= 0;
  const loc = computeILSAndBird(s, ils, ils.runwayCourseRad * R2D);
  const gsDots = loc.gsDeg / GS_DOT_DEG; // positive below the glideslope
  const mode5 =
    airborne && s.gearDown && loc.gsValid && Math.abs(loc.locDeg) < 2.5 && raFt >= 30 && raFt <= 1000;
  const hard = mode5 && raFt < 300 && gsDots > 2;
  const egpws = pullUp ? "PULL UP" : sinkRate ? "SINK RATE" : tooLowGear ? "TOO LOW GEAR" : mode5 && gsDots > 1.3 ? "GLIDESLOPE" : null;

  repeat("PULL UP", egpws === "PULL UP", 1);
  repeat("SINK RATE", egpws === "SINK RATE", 2);
  repeat("TOO LOW GEAR", egpws === "TOO LOW GEAR", 2);
  repeat("GLIDESLOPE", egpws === "GLIDESLOPE", hard ? 1 : lerp(gsDots, 1.3, 2.5, 3, 1), !hard);
  repeat("SPEED SPEED SPEED", airborne && s.lowEnergy, 5);
  repeat("RETARD", retard === "ON", 1);

  const overspeed = casKt > p.vmoKt + (a.overspeed ? OVERSPEED_OFF_KT : OVERSPEED_ON_KT);

  return { state: { raFt, called, retard, next, overspeed }, say, crc: gearNotDown(p, s, raFt), overspeed };
}
