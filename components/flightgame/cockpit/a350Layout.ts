import type { Readings } from "./instruments";
import type { Look } from "./look";

// Metres in the GLB's Y-up frame. Flight looks straight ahead from
// the first officer's right seat. Side views turn about the pilot's eye.
export const stations = {
  Captain:  { eye: [-0.663, 1.371, 0.928], yaw: 11.6, pitch: -19 },
  Deck:     { eye: [0, 1.48, 1.72], yaw: 0, pitch: -15.6 },
  Overhead: { eye: [0, 0.89, 1.29], yaw: 0, pitch: 71.5 },
  Pedestal: { eye: [0, 1.639, 1.047], yaw: 0, pitch: -68.3 },
  Right:    { eye: [0.602, 1.398, 0.94], yaw: 78, pitch: -40 },
  Left:     { eye: [-0.602, 1.398, 0.94], yaw: -78, pitch: -40 },
  Stowage:  { eye: [1.005, 1.375, 0.998], yaw: 149, pitch: -49 },
  Flight:   { eye: [0.602, 1.398, 0.94], yaw: 0, pitch: -15.5 },
} as const;
export type Station = keyof typeof stations;
export const views: Station[] = ["Flight", "Captain", "Deck", "Overhead", "Pedestal", "Right", "Stowage", "Left"];

export function stationLook(view: Station): Look {
  const { yaw, pitch } = stations[view];
  return { yaw, pitch, zoom: 1 };
}

export function stationFocal(view: Station, w: number, h: number, zoom: number) {
  // Fit the relevant assembly, with space for the inspection controls.
  const extent = {
    Captain: Math.max(1.05 * h, 1.19 * w),
    Deck: Math.max(1.72 * h, 1.12 * w),
    Pedestal: Math.max(0.86 * h, 1.55 * w),
    Overhead: Math.max(0.81 * h, 1.98 * w),
    Right: Math.max(1.13 * h, 1.42 * w),
    Left: Math.max(1.13 * h, 1.42 * w),
    Stowage: Math.max(1.15 * h, 1.28 * w),
    Flight: Math.max(0.77 * h, 0.96 * w),
  }[view];
  return w * h * zoom / extent;
}

// Local offsets along the engraved tracks. The source has the throttle
// handles at idle, both speedbrake and flap handles at 456, and gear down.
export function leverOffsets(d: Pick<Readings, "thrust" | "flaps" | "speedbrake" | "gearDown">) {
  const travel = d.thrust < 0 ? -34 * d.thrust : -133 * d.thrust;
  const gear = d.gearDown ? 0 : 43 * 0.00122;
  return {
    thrust: travel * 0.00108,
    flaps: (19 * d.flaps - 5) * 0.00108,
    speedbrake: (76 * d.speedbrake - 5) * 0.00108,
    gearY: gear * Math.cos(13 * Math.PI / 180),
    gearZ: -gear * Math.sin(13 * Math.PI / 180),
  };
}
