// The approach setup in words, shared by the quick setup's Ready card and
// the setup screens: where the aircraft joins the localizer, the planned
// heading, altitude, configuration and speed, and the weather.
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { GameStartPlan } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import type { Turbulence, WindSetting } from "@/sim/world/wind";
import { GAME_ILS, GAME_RUNWAY_ID } from "@/sim/world/runways";

import type { SetupChoices } from "./choices";
import { turbulenceText, windSummary } from "./weather";

export const RUNWAY_COURSE_DEG = GAME_ILS.runwayCourseRad * (180 / Math.PI);
export const RUNWAY_ID = GAME_RUNWAY_ID;
// Where the glideslope meets the game's 3,000 ft, NM from the threshold.
export const GS_INTERCEPT_NM =
  (A320CEO_CFM56.initAltFt / M_TO_FT - GAME_ILS.thresholdElevation_m - GAME_ILS.tch_m) /
  Math.tan((GAME_ILS.glidePathDeg * Math.PI) / 180) /
  NM_TO_M;

export const confName = (conf: string, gearDown: boolean) =>
  `${conf === "0" ? "Clean" : `CONF ${conf}`}${gearDown ? ", gear down" : ""}`;

export function whereText(c: Pick<SetupChoices, "dist" | "angle" | "side">, plan: GameStartPlan): string {
  return c.angle === 0
    ? `Established on the localizer at ${c.dist} NM${plan.onGlideslope ? ", on the glideslope" : ""}`
    : `Starting ${c.dist} NM out, joining the localizer at ${plan.joinNm.toFixed(1)} NM from the ${c.side === "R" ? "right" : "left"}, ${c.angle}° intercept`;
}

export const planText = (plan: GameStartPlan) =>
  `HDG ${String(plan.headingDeg).padStart(3, "0")}° · ${plan.altFt.toLocaleString("en-GB")} ft · ${confName(plan.conf, plan.gearDown)} · ${plan.casKt} kt`;

// The wind on the runway, then the turbulence unless it is shown beside it.
export function weatherText(wind: WindSetting, turbulence: Turbulence, withTurbulence = true): string {
  const w = windSummary(wind, RUNWAY_COURSE_DEG);
  if (!withTurbulence) return w;
  return `${w} · ${turbulenceText(turbulence).toLowerCase()}`;
}

// The start in a few words: "10 NM, straight in"; "8 NM, 30° from the left".
export const whereShort = (c: Pick<SetupChoices, "dist" | "angle" | "side">) =>
  `${c.dist} NM, ${c.angle === 0 ? "straight in" : `${c.angle}° from the ${c.side === "L" ? "left" : "right"}`}`;
