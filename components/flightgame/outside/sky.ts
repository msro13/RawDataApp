import type { Conditions, TimeOfDay } from "../setup/conditions";
import { OUTSIDE as C } from "../theme";

// Artistic lighting presets in sRGB. Azimuth clockwise from north for a
// runway on the scenery's course (SCENERY_ILS in sim/world/runways.ts),
// elevation above the horizon. The low sun changes sides between dawn and dusk.
export const SKY = {
  dawn:    { horizon: "#ffbd91", mid: "#998bb0", top: "#384e82", sun: "#ffad76", az: 74, el: 3, direct: 0.85, ambient: 0.75, glow: 0.34 },
  morning: { horizon: "#ffe0b5", mid: "#89b5dc", top: "#4279b3", sun: "#ffdbad", az: 92, el: 19, direct: 2.3, ambient: 1.38, glow: 0.08 },
  day:     { horizon: C.skyHorizon, mid: "#82a1cb", top: C.skyTop, sun: "#fff4e2", az: 160, el: 38, direct: 1.9, ambient: 1.6, glow: 0 },
  dusk:    { horizon: "#f88b62", mid: "#775886", top: "#202e5b", sun: "#ff8f60", az: 282, el: 2, direct: 0.6, ambient: 0.4, glow: 0.45 },
  night:   { horizon: "#27334c", mid: "#101c38", top: "#050c1b", sun: "#a7c7ff", az: 232, el: 32, direct: 0.055, ambient: 0.1, glow: 0.52 },
} satisfies Record<TimeOfDay, object>;

export function blend(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const byte = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return "#" + ((byte(16) << 16) + (byte(8) << 8) + byte(0)).toString(16).padStart(6, "0");
}

export function skyFor({ timeOfDay = "day", rain = "off", cloudBaseFt, visibilityM }: Partial<Conditions> & { cloudBaseFt?: number; visibilityM: number }) {
  const sky = SKY[timeOfDay];
  const wet = rain !== "off";
  const overcast = wet || cloudBaseFt !== undefined;
  const night = timeOfDay === "night";
  const cloud = wet ? blend(sky.mid, "#263342", night ? 0.15 : 0.54) : timeOfDay === "day" ? C.overcast : sky.mid;
  const haze = wet ? 0.62 : visibilityM < 5000 ? 0.9 : 0.44;
  const horizon = !overcast ? sky.horizon : !wet && timeOfDay === "day"
    ? (visibilityM < 5000 ? C.fog : blend(C.overcast, C.fog, 0.5))
    : blend(sky.horizon, cloud, haze);
  return {
    ...sky, wet, overcast, night, cloud, horizon,
    mid: overcast ? cloud : sky.mid,
    top: overcast ? blend(cloud, sky.top, 0.24) : sky.top,
    ambient: sky.ambient * (wet ? 1.05 : overcast ? 1.5 : 1),
    direct: overcast ? 0 : sky.direct,
    glow: Math.max(sky.glow, wet ? 0.28 : 0, 0.4 * (1 - visibilityM / 3000)),
  };
}
