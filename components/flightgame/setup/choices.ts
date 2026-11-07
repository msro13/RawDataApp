// The approach setup's choices, shared by the quick setup and the full
// setup screen (and its iOS twin): their defaults, and saving them so the
// quick setup runs only until a first approach is set up, after which the
// setup screen opens with the last choices. Saved as JSON with the wind as
// its ATIS text, so a change to the presets keeps what still matches.
import {
  DEFAULT_SENSITIVITY,
  parseSensitivity,
  type StickSensitivity,
} from "@/components/flightgame/controls/sensitivity";
import type { GameStart } from "@/sim/headless/scenarios";
import { windText, type Turbulence } from "@/sim/world/wind";

import { readSaved, writeSaved } from "./store";
import {
  DEFAULT_TURBULENCE,
  DEFAULT_VISIBILITY,
  DEFAULT_WIND,
  parseVisibility,
  TURBULENCE,
  WIND_PRESETS,
  type Visibility,
} from "./weather";

export type SetupChoices = {
  dist: number; // NM on final where the aircraft joins the localizer, 2–20
  angle: number; // intercept angle, 0 (established) to 90, in 5° steps
  side: GameStart["side"];
  windIndex: number; // in WIND_PRESETS
  turbulence: Turbulence;
  visibility: Visibility; // and the cloud base
  sens: StickSensitivity;
};

export const DEFAULT_CHOICES: SetupChoices = {
  dist: 10,
  angle: 0,
  side: "R",
  windIndex: DEFAULT_WIND,
  turbulence: DEFAULT_TURBULENCE,
  visibility: DEFAULT_VISIBILITY,
  sens: DEFAULT_SENSITIVITY,
};

const VERSION = 1;

const inRange = (v: unknown, lo: number, hi: number, step: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi && v % step === 0 ? v : fallback;

// The saved choices, or null when there are none (first launch) or they do
// not read; each field that does not read takes its default. Read once,
// then kept with what is saved since.
let cache: SetupChoices | null | undefined;
export function savedChoices(): SetupChoices | null {
  if (cache === undefined) cache = loadChoices();
  return cache;
}

function loadChoices(): SetupChoices | null {
  const text = readSaved();
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== VERSION) return null;
    const windIndex = WIND_PRESETS.findIndex((w) => windText(w) === o.wind);
    return {
      dist: inRange(o.dist, 2, 20, 1, DEFAULT_CHOICES.dist),
      angle: inRange(o.angle, 0, 90, 5, DEFAULT_CHOICES.angle),
      side: o.side === "L" ? "L" : "R",
      windIndex: windIndex >= 0 ? windIndex : DEFAULT_CHOICES.windIndex,
      turbulence: TURBULENCE.find((t) => t.value === o.turbulence)?.value ?? DEFAULT_CHOICES.turbulence,
      visibility: parseVisibility(o.visibility),
      sens: parseSensitivity(o.sens),
    };
  } catch {
    return null;
  }
}

export function saveChoices(c: SetupChoices): void {
  cache = c;
  writeSaved(
    JSON.stringify({
      v: VERSION,
      dist: c.dist,
      angle: c.angle,
      side: c.side,
      wind: windText(WIND_PRESETS[c.windIndex] ?? WIND_PRESETS[DEFAULT_WIND]),
      turbulence: c.turbulence,
      visibility: c.visibility,
      sens: c.sens,
    })
  );
}

// The game's route parameters for a start (FlightGameScreen's parseStart).
export const startParams = (c: SetupChoices) => ({
  dist: String(c.dist),
  angle: String(c.angle),
  side: c.side,
  wind: windText(WIND_PRESETS[c.windIndex] ?? WIND_PRESETS[DEFAULT_WIND]),
  turb: c.turbulence,
  vis: c.visibility,
  sens: c.sens,
});
