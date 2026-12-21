// The eye stays at the selected station. Positive yaw looks right, positive
// pitch looks up. Scale changes the focal length, never the seat position.
export type Look = { yaw: number; pitch: number; zoom: number };
export const FORWARD: Look = { yaw: 9, pitch: -16, zoom: 1 };

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export function focal(height: number, width: number, zoom: number) {
  // A taller field in portrait, so both the runway and the PFD fit.
  const degrees = clamp(90 - 16 * width / height, 58, 84);
  return height * zoom / (2 * Math.tan(degrees * Math.PI / 360));
}

export function drag(look: Look, dx: number, dy: number, f: number, extended = false): Look {
  const degrees = 180 / (Math.PI * f);
  return {
    yaw: clamp(look.yaw - dx * degrees, extended ? -155 : -83, extended ? 155 : 85),
    pitch: clamp(look.pitch + dy * degrees, extended ? -89 : -72, extended ? 89 : 53),
    zoom: look.zoom,
  };
}

export function pinch(look: Look, before: number, after: number): Look {
  if (before < 1 || after < 1) return look;
  return { ...look, zoom: clamp(look.zoom * after / before, 0.8, 4) };
}

// A double tap looks ahead again, easing back over this long.
export const RECENTRE_MS = 350;

// Part of the way from one look to another, eased in and out: 0 a, 1 b.
export function blend(a: Look, b: Look, k: number): Look {
  const t = clamp(k, 0, 1);
  const s = t * t * (3 - 2 * t);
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
