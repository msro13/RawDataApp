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

// The visibility and the cloud base for the windshield's outside view
// (decided 7 Nov 2026): a clear day, haze under a 1,000 ft base, the CAT I
// minima (cloud at the 200 ft decision height, RVR 550 m) and thick fog
// below them, where the approach most likely ends in a go-around. Heights
// above the runway.
export type Visibility = "CLEAR" | "HAZE" | "MINIMA" | "FOG";
export type VisibilityPreset = { value: Visibility; label: string; cloudBaseFt?: number; visibilityM: number };
export const VISIBILITY: VisibilityPreset[] = [
  { value: "CLEAR", label: "Clear", visibilityM: 10_000 },
  { value: "HAZE", label: "Haze", cloudBaseFt: 1000, visibilityM: 3000 },
  { value: "MINIMA", label: "Minima", cloudBaseFt: 200, visibilityM: 550 },
  { value: "FOG", label: "Fog", cloudBaseFt: 100, visibilityM: 300 },
];
export const DEFAULT_VISIBILITY: Visibility = "CLEAR";
export const visibilityPreset = (v: Visibility) => VISIBILITY.find((p) => p.value === v) ?? VISIBILITY[0];
export const parseVisibility = (v: unknown): Visibility =>
  VISIBILITY.find((p) => p.value === v)?.value ?? DEFAULT_VISIBILITY;

// "Cloud 200 ft, RVR 550 m"; a visibility of 1,500 m or more in km.
export function visibilityText(v: Visibility): string {
  const p = visibilityPreset(v);
  const vis = p.visibilityM >= 1500 ? `visibility ${p.visibilityM / 1000} km` : `RVR ${p.visibilityM} m`;
  return p.cloudBaseFt === undefined ? `No cloud, ${vis}` : `Cloud ${p.cloudBaseFt.toLocaleString("en-GB")} ft, ${vis}`;
}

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
