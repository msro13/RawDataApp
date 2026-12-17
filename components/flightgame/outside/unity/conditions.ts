import { WIPERS } from "../rain";
import { skyFor } from "../sky";
import type { OutsideWeather } from "../scene";

// The first two fields are the original bridge protocol. Lighting and
// wiper parameters are sent once, separately from the per-frame pose.
export function weatherCsv(w: OutsideWeather): string {
  const fields = [Math.round(w.visibilityM), Math.round(w.cloudBaseFt ?? -1)];
  const sky = skyFor(w);
  if (!sky.wet && (!w.timeOfDay || w.timeOfDay === "day")) return fields.join(",");
  const wipe = w.rain && w.rain !== "off" ? WIPERS[w.rain] : undefined;
  return [...fields, wipe?.density ?? 0, wipe?.stroke ?? 1, wipe?.period ?? 2,
    sky.ambient, sky.direct, sky.az, sky.el,
    ...[sky.horizon, sky.mid, sky.top, sky.cloud, sky.sun].map((c) => parseInt(c.slice(1), 16)),
    w.wind?.fromDeg ?? 0, w.wind?.speedKt ?? 0].join(",");
}
