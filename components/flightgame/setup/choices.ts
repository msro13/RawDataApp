// The approach setup's choices (Setup, app/setup: three modal steps), their
// defaults and their saved text (saved.ts keeps them on the device, so the
// next approach starts from the last one).
// Saved as JSON with the wind as its ATIS text. Version 2 (13 Nov 2026):
// free values from the sliders (distance 2–15 NM, intercept 0–90°, any
// wind) and a ceiling; version 1's fixed winds and visibility presets are
// read into it.
import {
  DEFAULT_SENSITIVITY,
  savedSensitivity,
  SENSITIVITY_MARK,
  type StickSensitivity,
} from "@/components/flightgame/controls/sensitivity";
import type { GameStart } from "@/sim/headless/scenarios";
import { TURN_DEG, turnWind } from "@/sim/world/runways";
import { parseWindText, windText, type Turbulence, type WindSetting } from "@/sim/world/wind";

import { conditionsOf, customConditions, DAYLIGHT, type Conditions } from "./conditions";
import {
  CEILINGS,
  ceilingOfPreset,
  DEFAULT_TURBULENCE,
  DEFAULT_WIND_SETTING,
  parseVisibility,
  TURBULENCE,
  WIND_LIMITS,
} from "./weather";

export type SetupChoices = Conditions & {
  dist: number; // NM on final where the aircraft joins the localizer
  angle: number; // intercept angle, 0 (straight in) to 90, in 5° steps
  side: GameStart["side"];
  wind: WindSetting; // without the turbulence
  turbulence: Turbulence;
  ceilingFt: number | null; // one of CEILINGS; null: no ceiling
  sens: StickSensitivity;
  // A failure may come on the approach, unannounced (sim/failures: a
  // windshear, or nothing); its memory items are debriefed. Saved without a
  // version change: an older build ignores it, and a setup saved before it
  // reads as off.
  surprise: boolean;
};

export const DIST_MIN = 2;
export const DIST_MAX = 15;
export const ANGLE_STEP = 5;

// A first approach (decided 18 Nov 2026, the user: Home's "Fly now"): 3 NM
// straight in, calm, no cloud.
export const DEFAULT_CHOICES: SetupChoices = {
  ...DAYLIGHT,
  dist: 3,
  angle: 0,
  side: "R",
  wind: DEFAULT_WIND_SETTING,
  turbulence: DEFAULT_TURBULENCE,
  ceilingFt: null,
  sens: DEFAULT_SENSITIVITY,
  surprise: false,
};

const VERSION = 2;
// Saved beside the wind since runway 35 (27 Dec 2026): without it the wind is
// runway 36's, and is turned with the runway to blow across it as it did. The
// link of a challenge (community/invite.ts) keeps 36's, for every version.
export const WIND_RUNWAY = "35";

const clampStep = (v: unknown, lo: number, hi: number, step: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v / step) * step)) : fallback;

// A wind as the sliders can set it.
export function clampWind(w: WindSetting): WindSetting {
  const speedKt = clampStep(w.speedKt, 0, WIND_LIMITS.maxKt, 1, 0);
  let fromDeg = clampStep(w.fromDeg, 0, 360, WIND_LIMITS.dirStep, 360);
  if (fromDeg === 0) fromDeg = 360;
  const gust = w.gustKt !== undefined ? clampStep(w.gustKt - w.speedKt, 0, WIND_LIMITS.maxGustKt, 1, 0) : 0;
  return gust > 0 && speedKt > 0 ? { fromDeg, speedKt, gustKt: speedKt + gust } : { fromDeg, speedKt };
}

// The choices in a saved text, or null when it does not read; each field
// that does not read takes its default.
export function parseChoices(text: string | null): SetupChoices | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || (o.v !== 1 && o.v !== VERSION)) return null;
    const read = parseWindText(typeof o.wind === "string" ? o.wind : undefined);
    const wind = read && o.v === VERSION && o.rwy !== WIND_RUNWAY ? turnWind(read, TURN_DEG) : read;
    const ceilingFt =
      o.v === 1 ? ceilingOfPreset(parseVisibility(o.visibility)) : CEILINGS.includes(o.ceilingFt) ? (o.ceilingFt as number | null) : null;
    return {
      ...conditionsOf(o),
      dist: clampStep(o.dist, DIST_MIN, DIST_MAX, 1, DEFAULT_CHOICES.dist),
      angle: clampStep(o.angle, 0, 90, ANGLE_STEP, DEFAULT_CHOICES.angle),
      side: o.side === "L" ? "L" : "R",
      wind: wind && wind.speedKt > 0 ? clampWind({ fromDeg: wind.fromDeg, speedKt: wind.speedKt, gustKt: wind.gustKt }) : DEFAULT_CHOICES.wind,
      turbulence: TURBULENCE.find((t) => t.value === o.turbulence)?.value ?? DEFAULT_CHOICES.turbulence,
      ceilingFt,
      sens: savedSensitivity(o.sens, o.sensMark),
      surprise: o.surprise === true,
    };
  } catch {
    return null;
  }
}

export function serializeChoices(c: SetupChoices): string {
  return JSON.stringify({
    v: VERSION,
    ...customConditions(c),
    dist: c.dist,
    angle: c.angle,
    side: c.side,
    rwy: WIND_RUNWAY,
    wind: windText(c.wind),
    turbulence: c.turbulence,
    ceilingFt: c.ceilingFt,
    sens: c.sens,
    sensMark: SENSITIVITY_MARK,
    surprise: c.surprise,
  });
}

// The game's route parameters for a start (parseStartParams reads them).
export const startParams = (c: SetupChoices) => ({
  ...customConditions(c),
  dist: String(c.dist),
  angle: String(c.angle),
  side: c.side,
  wind: windText(c.wind),
  turb: c.turbulence,
  ceil: c.ceilingFt === null ? "none" : String(c.ceilingFt),
  sens: c.sens,
  ...(c.surprise ? { fail: "surprise" } : {}),
});

// The start the game's route parameters give (startParams writes them; a
// launch without a distance flies the game's default start). Moved here
// from the game's screen on 1 Dec 2026, so the round trip is tested.
const TURBULENCES: Turbulence[] = ["NONE", "LIGHT", "MODERATE"];
const clampTo = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export function parseStartParams(p: { dist?: string; angle?: string; side?: string; wind?: string; turb?: string }): GameStart | undefined {
  if (p.dist === undefined) return undefined;
  const num = (v: string | undefined, lo: number, hi: number, fallback: number) => {
    const x = Number(v);
    return v !== undefined && v !== "" && Number.isFinite(x) ? clampTo(x, lo, hi) : fallback;
  };
  const turbulence = TURBULENCES.find((t) => t === p.turb) ?? "NONE";
  return {
    distNm: num(p.dist, 2, 20, 10),
    angleDeg: num(p.angle, 0, 90, 0),
    side: p.side === "L" ? "L" : "R",
    wind: parseWindText(p.wind, turbulence) ?? { fromDeg: 0, speedKt: 0, turbulence },
  };
}
