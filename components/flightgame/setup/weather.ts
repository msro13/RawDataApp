// The weather the approach setup offers: tower winds for the game's runway
// (09), from calm to a strong gusty crosswind and a tailwind at the limit,
// and the turbulence. Shared by FlightSetupScreen.tsx and its iOS twin.
import { CALM, windComponents, windText, type Turbulence, type WindSetting } from "@/sim/world/wind";

export const WIND_PRESETS: WindSetting[] = [
  CALM,
  { fromDeg: 90, speedKt: 10 }, // on the nose
  { fromDeg: 60, speedKt: 12 }, // light, from the left
  { fromDeg: 130, speedKt: 15, gustKt: 25 }, // gusty, from the right
  { fromDeg: 180, speedKt: 15 }, // across, from the right
  { fromDeg: 360, speedKt: 20, gustKt: 30 }, // across, from the left, gusty
  { fromDeg: 150, speedKt: 25, gustKt: 35 }, // strong and gusty, from the right
  { fromDeg: 270, speedKt: 10 }, // tailwind, the limit
  { fromDeg: 230, speedKt: 12 }, // tailwind, from the right
];
export const DEFAULT_WIND = 2; // a typical day: 060/12

export const TURBULENCE: { value: Turbulence; label: string }[] = [
  { value: "NONE", label: "None" },
  { value: "LIGHT", label: "Light" },
  { value: "MODERATE", label: "Moderate" },
];
export const DEFAULT_TURBULENCE: Turbulence = "LIGHT";

// The picker's name for a wind: "Calm" or the ATIS form.
export const windLabel = (w: WindSetting) => (w.speedKt > 0 ? windText(w) : "Calm");

// What the wind does on the runway: "Headwind 10 kt, crosswind 6 kt from
// the left, gusting 25 kt".
export function windSummary(w: WindSetting, courseDeg: number): string {
  if (w.speedKt <= 0) return "Calm";
  const { headKt, crossKt } = windComponents(w.fromDeg, w.speedKt, courseDeg);
  const parts: string[] = [];
  const head = Math.round(headKt);
  const cross = Math.round(crossKt);
  if (head !== 0) parts.push(`${head > 0 ? "Headwind" : "Tailwind"} ${Math.abs(head)} kt`);
  if (cross !== 0) parts.push(`crosswind ${Math.abs(cross)} kt from the ${cross > 0 ? "right" : "left"}`);
  if (w.gustKt !== undefined && w.gustKt > w.speedKt) parts.push(`gusting ${w.gustKt} kt`);
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
