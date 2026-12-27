import { TURN_DEG, turnWind } from "@/sim/world/runways";

import { WIPERS } from "../rain";
import { skyFor } from "../sky";
import type { OutsideWeather } from "../scene";

// The first two fields are the original bridge protocol. Lighting and
// wiper parameters are sent once, separately from the per-frame pose.
export function weatherCsv(w: OutsideWeather, frame: "flight" | "replay" = "flight"): string {
  // Film winds are already in the scenery's frame.
  const wind = w.wind && frame === "flight" ? turnWind(w.wind, -TURN_DEG) : w.wind;
  const fields = [Math.round(w.visibilityM), Math.round(w.cloudBaseFt ?? -1)];
  const sky = skyFor(w);
  if (!sky.wet && (!w.timeOfDay || w.timeOfDay === "day")) {
    // Keep Unity's clear-day panorama. Older bridges read the first two
    // fields, newer ones also use the wind to drive the lake.
    if (wind) fields.push(wind.fromDeg, wind.speedKt);
    return fields.join(",");
  }
  const wipe = w.rain && w.rain !== "off" ? WIPERS[w.rain] : undefined;
  return [...fields, wipe?.density ?? 0, wipe?.stroke ?? 1, wipe?.period ?? 2,
    sky.ambient, sky.direct, sky.az, sky.el,
    ...[sky.horizon, sky.mid, sky.top, sky.cloud, sky.sun].map((c) => parseInt(c.slice(1), 16)),
    wind?.fromDeg ?? 0, wind?.speedKt ?? 0].join(",");
}
