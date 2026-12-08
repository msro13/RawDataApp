// The GPWS cautions the caution drills give (decided 8 Dec 2026, the user:
// the terrain memory items, PRO-ABN-34 p.278-279): mode 1's SINK RATE (and
// its PULL UP), mode 4A's TOO LOW GEAR and mode 5's GLIDE SLOPE, as the
// game's warning computer has the first two (sim/aircraft/aural.ts, which
// also says them) and Honeywell's MK V/VII pilot's guide gives mode 5:
// below 1,000 ft RA (500 ft descending slower than 500 fpm) and 30 ft,
// gear down and the localizer within 2 dots, 1.3 dots under the glideslope
// (soft, half volume), or 2 dots under 300 ft (hard, louder and faster).
// Mode 5 is drill-only: the game's angled starts join the localizer under
// the glideslope, where it would call each time (aural.ts, 18 Nov 2026).
import { pullUpLimit, sinkRateLimit } from "../aircraft/aural";
import type { GpwsCaution } from "./types";

export const GS_SOFT_DOTS = 1.3;
export const GS_HARD_DOTS = 2;
const GS_TOP_FT = 1000;
const GS_TOP_SLOW_FT = 500; // descending slower than 500 fpm
const GS_HARD_TOP_FT = 300;
const GS_BOTTOM_FT = 30;
const GS_LOC_DOTS = 2;
// The voice's repetition: soft about every 3 s, hard every 1.5 s
// (estimates; Honeywell: faster as the deviation grows).
export const GS_SOFT_EVERY_S = 3;
export const GS_HARD_EVERY_S = 1.5;

export type GpwsView = {
  airborne: boolean;
  raFt: number;
  vsFpm: number; // up +
  casKt: number;
  gearDownLocked: boolean;
  gsDots: number | null; // + below the path
  locDots: number | null;
};

export type GpwsNow = {
  pullUp: boolean;
  sinkRate: boolean;
  tooLowGear: boolean;
  glideSlope: "SOFT" | "HARD" | null;
};

export function gpwsNow(v: GpwsView): GpwsNow {
  const h = v.raFt;
  const mode1 = v.airborne && h >= 10 && h <= 2450;
  const pullUp = mode1 && -v.vsFpm > pullUpLimit(h);
  const sinkRate = mode1 && !pullUp && -v.vsFpm > sinkRateLimit(h);
  const tooLowGear = v.airborne && h < 500 && !v.gearDownLocked && v.casKt < 190 && v.vsFpm <= 0;
  let glideSlope: GpwsNow["glideSlope"] = null;
  const top = v.vsFpm > -500 ? GS_TOP_SLOW_FT : GS_TOP_FT;
  const armed =
    v.airborne &&
    v.gearDownLocked &&
    v.gsDots !== null &&
    v.locDots !== null &&
    Math.abs(v.locDots) <= GS_LOC_DOTS &&
    h >= GS_BOTTOM_FT &&
    h <= top;
  if (armed && v.gsDots! >= GS_HARD_DOTS && h <= GS_HARD_TOP_FT) glideSlope = "HARD";
  else if (armed && v.gsDots! >= GS_SOFT_DOTS) glideSlope = "SOFT";
  return { pullUp, sinkRate, tooLowGear, glideSlope };
}

// Is this drill's caution on now?
export function cautionOn(c: GpwsCaution, g: GpwsNow): boolean {
  switch (c) {
    case "SINK RATE":
      return g.sinkRate || g.pullUp;
    case "TOO LOW GEAR":
      return g.tooLowGear;
    case "GLIDE SLOPE":
      return g.glideSlope !== null;
  }
}
