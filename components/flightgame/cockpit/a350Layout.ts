import type { Readings } from "./instruments";
import type { Look } from "./look";

// Metres in the GLB's Y-up frame. Flight looks straight ahead from
// the first officer's right seat. Side views turn about the pilot's eye.
const firstOfficer = [0.58, 1.48, 0.88] as const;
export const stations = {
  Captain:  { eye: [-0.663, 1.371, 0.928], yaw: 11.6, pitch: -19 },
  Deck:     { eye: [0, 1.48, 1.72], yaw: 0, pitch: -15.6 },
  Overhead: { eye: [0, 0.89, 1.29], yaw: 0, pitch: 71.5 },
  Pedestal: { eye: [0, 1.639, 1.047], yaw: 0, pitch: -68.3 },
  Right:    { eye: firstOfficer, yaw: 78, pitch: -40 },
  Left:     { eye: [-0.602, 1.398, 0.94], yaw: -78, pitch: -40 },
  Stowage:  { eye: [1.005, 1.375, 0.998], yaw: 149, pitch: -49 },
  Flight:   { eye: firstOfficer, yaw: 0, pitch: -19 },
} as const;
export type Station = keyof typeof stations;
export const views: Station[] = ["Flight", "Captain", "Deck", "Overhead", "Pedestal", "Right", "Stowage", "Left"];

// The A320's stations (a320Layout.ts) have the same names.
export type Aim = { eye: readonly [number, number, number]; yaw: number; pitch: number };
export function stationLook(view: Station, frame?: FlightFrame, all: Record<Station, Aim> = stations): Look {
  const { yaw, pitch } = all[view];
  return { yaw, pitch: view === "Flight" && frame ? frame.pitch : pitch, zoom: 1 };
}

// The right seat's display is on the right half of the glass. Reserve
// the rest for navigation and the configuration strip beneath it.
export const NAV_SHARE = 0.8;
const FOCAL_PER_HEIGHT = 1.12;

export type FlightInsets = { top: number; bottom: number; left: number; right: number; controlsTop: number };

// Insets are in screen points. On narrow screens the PFD sits above the
// thumb controls. The ND remains just to the left, reachable by panning.
export function flightFrame(w: number, h: number, insets: FlightInsets) {
  const edge = Math.max(10, h * 0.027);
  const gap = w - insets.left - insets.right - 2 * edge;
  const above = gap < 0.54 * (h - insets.top - insets.bottom);
  const floor = above ? insets.controlsTop : h - insets.bottom;
  const height = Math.max(1, floor - insets.top);
  // Aim for 60% of the usable height. Give the ND room beside it down
  // to a 52% minimum, then prioritise the PFD if both cannot fit.
  const available = above ? w - 2 * edge : Math.max(0.52 * height, gap / (1 + NAV_SHARE));
  const size = Math.max(1, Math.min(0.60 * height, available));
  const top = floor - size - edge;
  // Keep the PFD near the runway centreline while clearing both thumbs.
  const roomLeft = insets.left + edge + size * (0.5 + NAV_SHARE);
  const roomRight = w - insets.right - edge - size / 2;
  const centre = above ? w / 2 : Math.min(roomRight, Math.max(w / 2, roomLeft));
  const navGap = above ? (centre - size / 2 + edge) / size : 0;
  // The runway on final is 5–9° below the aircraft axis, the near wiper
  // around 13°. Aim so the top of the glass sits at 15° below the nose.
  const focal = height * FOCAL_PER_HEIGHT;
  const pitch = -15 - Math.atan2(h / 2 - top, focal) * 180 / Math.PI;
  return { w, h, centre, top, size, focal, pitch, navGap };
}
export type FlightFrame = ReturnType<typeof flightFrame>;

export function stationFocal(view: Station, w: number, h: number, zoom: number, frame?: FlightFrame) {
  if (view === "Flight") return (frame ? frame.focal * h / frame.h : h * FOCAL_PER_HEIGHT) * zoom;
  // Fit the relevant assembly, with space for the inspection controls.
  const extent = {
    Captain: Math.max(1.05 * h, 1.19 * w),
    Deck: Math.max(1.72 * h, 1.12 * w),
    Pedestal: Math.max(0.86 * h, 1.55 * w),
    Overhead: Math.max(0.81 * h, 1.98 * w),
    Right: Math.max(1.13 * h, 1.42 * w),
    Left: Math.max(1.13 * h, 1.42 * w),
    Stowage: Math.max(1.15 * h, 1.28 * w),
  }[view];
  return w * h * zoom / extent;
}

// The thrust and flap levers turn about a shaft under the pedestal, at `y`
// and `z`, and their guides' faces curve about it `r` away: metres.
export const QUADRANT = { y: 0.324, z: 0.416, r: 0.3 } as const;
export const FLAP_GUIDE = { x: 0.1289, y: 0.5045, z: 0.8071, r: 0.11 } as const;
// How far up the levers the pilots' hands are.
export const THRUST_GRIP_R = 0.388, FLAP_HANDLE_R = 0.161;
const IDLE_Z = 0.4679, FLAPS_Z = 0.7715; // where offsets of nothing leave them
// How far aft of upright they lean, radians, from leverOffsets().
export const thrustTurn = (offset: number) => (IDLE_Z - QUADRANT.z + offset) / QUADRANT.r;
export const flapTurn = (offset: number) => (FLAPS_Z - FLAP_GUIDE.z + offset) / FLAP_GUIDE.r;

// Offsets along the engraved tracks: the thrust levers from idle, the
// speedbrake and flap levers from 456 on the poster, the gear from down.
export function leverOffsets(d: Pick<Readings, "thrust" | "flaps" | "speedbrake" | "gearDown" | "gearLever">) {
  const travel = d.thrust < 0 ? -34 * d.thrust : -133 * d.thrust;
  const gear = (1 - (d.gearLever ?? (d.gearDown ? 1 : 0))) * 43 * 0.00122;
  return {
    thrust: travel * 0.00108,
    flaps: (19 * d.flaps - 5) * 0.00108,
    speedbrake: (76 * d.speedbrake - 5) * 0.00108,
    gearY: gear * Math.cos(13 * Math.PI / 180),
    gearZ: -gear * Math.sin(13 * Math.PI / 180),
  };
}
