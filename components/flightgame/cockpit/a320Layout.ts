import { Matrix4 } from "three";

import { PANEL_TILT } from "./deckLayout";
import { SIDE } from "./glassProjection";
import type { Look } from "./look";

// The A321's free look (21 Dec 2026, the user: "Add free look view", the
// A350's own for the flight deck cut from A320 Cockpit 2, a320Look.ts). In
// a320.data.json's frame, which deckLayout.ts measures: the source's units
// (about 4.12 m each), y up, the nose towards -z.
export const a320Stations = {
  Flight:   { eye: [-0.097, 0.208, 0.13], yaw: 0, pitch: -16.4 },
  Captain:  { eye: [-0.11, 0.16, 0.05], yaw: 0, pitch: -31 },
  Deck:     { eye: [0, 0.27, 0.34], yaw: 0, pitch: -16 },
  Overhead: { eye: [0, 0.2, 0.14], yaw: 0, pitch: 62 },
  Pedestal: { eye: [0, 0.24, 0.14], yaw: 0, pitch: -62 },
} as const;
export type A320Station = keyof typeof a320Stations;
export const a320Views: A320Station[] = ["Flight", "Captain", "Deck", "Overhead", "Pedestal"];
// The model is small in its own units: the lens's near plane is nearer.
export const A320_NEAR = 0.002;

export function a320Look(view: A320Station): Look {
  const { yaw, pitch } = a320Stations[view];
  return { yaw, pitch, zoom: 1 };
}

export function a320Focal(view: A320Station, w: number, h: number, zoom: number) {
  // Fit what the station looks at, with room for the controls at the foot.
  const extent = {
    Flight: Math.max(0.77 * h, 0.96 * w),
    Captain: Math.max(1.05 * h, 1.19 * w),
    Deck: Math.max(1.1 * h, 1.12 * w),
    Overhead: Math.max(1.05 * h, 1.4 * w),
    Pedestal: Math.max(0.95 * h, 1.35 * w),
  }[view];
  return w * h * zoom / extent;
}

// The four displays where deckLayout.ts draws them over the fixed deck:
// 0.0428 by 0.0398 (upright) each, their tops at 0.1041, on the panel's
// face tilted back by PANEL_TILT. Each pilot's PFD and ND are drawn as one
// row (A350Glass's), the gap between the two screens kept.
const SLOPE = Math.tan(PANEL_TILT);
const SCREEN_W = 0.0428, SCREEN_H = 0.0398, TOP = 0.1041;
export const panelZ = (y: number) => -(0.045 + SLOPE * y);
export const screenLefts = { captainPfd: -0.1553, captainNd: -0.1068, firstOfficerNd: 0.0641, firstOfficerPfd: 0.1126 };
export const A320_GLASS_GAP = SIDE * (screenLefts.captainNd - screenLefts.captainPfd - SCREEN_W) / SCREEN_W;
const px = SCREEN_W / SIDE, py = SCREEN_H / SIDE;
export const a320Faces = [screenLefts.captainPfd, screenLefts.firstOfficerNd].map(x => new Matrix4().set(
  px, 0, 0, x,
  0, -py, 0, TOP,
  0, SLOPE * py, 1, panelZ(TOP),
  0, 0, 0, 1,
));

// The upper and lower ECAM displays, painted in the cabin (a320Look.ts):
// their centres and sizes on the panel's face.
const ecam = (top: number, height: number) => ({
  x: -0.019 + 0.0439 / 2, y: top - height / 2, z: panelZ(top - height / 2), width: 0.0439, height: height / Math.cos(PANEL_TILT),
});
export const ecamScreens = { upper: ecam(0.1048, 0.0391), lower: ecam(0.0627, 0.0395) };

// The gear lever turns about its pivot, down by this much (A320Canvas's).
export const GEAR_PIVOT = [0, 0.054, -0.069] as const;
export const GEAR_DOWN_RAD = 0.68;
