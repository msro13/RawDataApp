// The weather of the approach setup (Setup, components/flightgame/setup):
// the wind's limits on its sliders, the turbulence, and the ceiling with
// the visibility that goes with it. The old fixed winds and visibility
// presets stay for choices saved before 13 Nov 2026 and for the game's
// older start links.
import { CALM, windComponents, windText, type Turbulence, type WindSetting } from "@/sim/world/wind";
import { RAIN_VIS_M, type Conditions, type Rain } from "./conditions";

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

// The wind sliders (decided 13 Nov 2026, the user: direction, speed and
// gusts, each a slider): from 010 to 360 in tens, 0 to 40 kt, gusts up to
// 20 kt above the wind.
export const WIND_LIMITS = { dirStep: 10, maxKt: 40, maxGustKt: 20 } as const;
// Calm by default (decided 18 Nov 2026, the user; it was 060/12), in the
// form the sliders read it back (clampWind: no direction 000): down runway
// 35, so a first wind is a headwind.
export const DEFAULT_WIND_SETTING: WindSetting = { fromDeg: 350, speedKt: 0 };
// The A320's limits the setup warns about (FCOM LIM): a 10 kt tailwind at
// landing, 38 kt of demonstrated crosswind (gusts included).
export const TAILWIND_LIMIT_KT = 10;
export const CROSSWIND_DEMO_KT = 38;

// The ceiling slider's stops, in feet above the runway; null: no ceiling
// (decided 13 Nov 2026, the user: turbulence and ceiling on the last step,
// the visibility following the ceiling).
export const CEILINGS: (number | null)[] = [100, 150, 200, 300, 400, 500, 700, 1000, 1500, 2000, 3000, null];
// The visibility under a ceiling, interpolated between these: thick fog at
// 100 ft (RVR 300 m), the CAT I minima at 200 ft (RVR 550 m), haze under
// 1,000 ft (3 km), clear above 3,000 ft. Estimates: real fog and cloud do
// not keep to one table.
const CEILING_VIS: [number, number][] = [
  [100, 300],
  [200, 550],
  [500, 1500],
  [1000, 3000],
  [2000, 6000],
  [3000, 10_000],
];
export const CLEAR_VISIBILITY_M = 10_000;

export function ceilingWeather(ceilingFt: number | null): { cloudBaseFt?: number; visibilityM: number } {
  if (ceilingFt === null) return { visibilityM: CLEAR_VISIBILITY_M };
  const pts = CEILING_VIS;
  if (ceilingFt <= pts[0][0]) return { cloudBaseFt: ceilingFt, visibilityM: pts[0][1] };
  for (let i = 1; i < pts.length; i++) {
    const [h1, v1] = pts[i];
    if (ceilingFt <= h1) {
      const [h0, v0] = pts[i - 1];
      const v = v0 + ((v1 - v0) * (ceilingFt - h0)) / (h1 - h0);
      return { cloudBaseFt: ceilingFt, visibilityM: Math.round(v / 50) * 50 };
    }
  }
  return { cloudBaseFt: ceilingFt, visibilityM: CLEAR_VISIBILITY_M };
}

export function approachWeather(ceilingFt: number | null, conditions: Conditions) {
  const w = ceilingWeather(ceilingFt);
  return { ...w, ...conditions, visibilityM: Math.min(w.visibilityM, RAIN_VIS_M[conditions.rain]) };
}

// "Cloud 200 ft, RVR 550 m"; "No ceiling, visibility 10 km".
export function ceilingText(ceilingFt: number | null, rain: Rain = "off"): string {
  const w = approachWeather(ceilingFt, { rain, timeOfDay: "day" });
  const vis = w.visibilityM >= 1500 ? `visibility ${Math.round(w.visibilityM / 100) / 10} km` : `RVR ${w.visibilityM} m`;
  return w.cloudBaseFt === undefined ? `No ceiling, ${vis}` : `Cloud ${w.cloudBaseFt.toLocaleString("en-GB")} ft, ${vis}`;
}

// What the ceiling means for the approach.
export function ceilingName(ceilingFt: number | null): string {
  if (ceilingFt === null) return "Clear";
  if (ceilingFt < 200) return "Below CAT I minima: expect a go-around";
  if (ceilingFt === 200) return "CAT I minima";
  if (ceilingFt < 1000) return "Low cloud";
  return "Overcast";
}

// The ceiling of an old visibility preset, for choices saved before.
export const ceilingOfPreset = (v: Visibility): number | null => visibilityPreset(v).cloudBaseFt ?? null;

// The ceiling in a start link: "none" or the feet; undefined when it does
// not read.
export function parseCeiling(v: string | undefined): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === "none") return null;
  const x = Number(v);
  return Number.isFinite(x) && x >= 50 && x <= 10_000 ? Math.round(x) : undefined;
}

export const TURBULENCE: { value: Turbulence; label: string }[] = [
  { value: "NONE", label: "None" },
  { value: "LIGHT", label: "Light" },
  { value: "MODERATE", label: "Moderate" },
];
export const DEFAULT_TURBULENCE: Turbulence = "NONE"; // calm air (light until 18 Nov 2026)

// "No turbulence", "Light turbulence", "Moderate turbulence".
export function turbulenceText(t: Turbulence): string {
  const label = TURBULENCE.find((x) => x.value === t)?.label ?? "None";
  return `${t === "NONE" ? "No" : label} turbulence`;
}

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
