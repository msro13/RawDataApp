// The eye stays at the selected station. Positive yaw looks right, positive
// pitch looks up. Scale changes the focal length, never the seat position.
export type Look = { yaw: number; pitch: number; zoom: number };

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export function drag(look: Look, dx: number, dy: number, f: number): Look {
  const degrees = 180 / (Math.PI * f);
  return {
    yaw: clamp(look.yaw - dx * degrees, -155, 155),
    pitch: clamp(look.pitch + dy * degrees, -89, 89),
    zoom: look.zoom,
  };
}

export function pinch(look: Look, before: number, after: number): Look {
  if (before < 1 || after < 1) return look;
  return { ...look, zoom: clamp(look.zoom * after / before, 0.8, 4) };
}

// A double tap looks ahead again, easing back over this long.
export const RECENTRE_MS = 350;

// A share of a movement's time to a share of its way, eased in and out.
export function eased(k: number): number {
  const t = clamp(k, 0, 1);
  return t * t * (3 - 2 * t);
}

// The floating displays' way to the panel, or back to the pilot.
export const DOCK_MS = 520;

// Part of the way from one look to another, eased in and out: 0 a, 1 b.
export function blend(a: Look, b: Look, k: number): Look {
  const s = eased(k);
  const on = (x: number, y: number) => x + (y - x) * s;
  return { yaw: on(a.yaw, b.yaw), pitch: on(a.pitch, b.pitch), zoom: on(a.zoom, b.zoom) };
}

// A finger's press or release: where (px) and when (ms).
export type Tap = { x: number; y: number; t: number };
const TAP_MS = 300; // a press no longer than this is a tap
const TAP_PX = 12; // nor one that moves further
const GAP_MS = 350; // between the two taps' releases
const NEAR_PX = 40; // the second tap near the first

// A short press that stayed put: a tap, not a drag.
export const isTap = (press: Tap, release: Tap) =>
  release.t - press.t <= TAP_MS && Math.hypot(release.x - press.x, release.y - press.y) <= TAP_PX;

// The second of two quick taps in one place, not a drag's end.
export function isDoubleTap(press: Tap, release: Tap, last: Tap | null): boolean {
  if (!last || !isTap(press, release)) return false;
  return release.t - last.t <= GAP_MS && Math.hypot(release.x - last.x, release.y - last.y) <= NEAR_PX;
}
