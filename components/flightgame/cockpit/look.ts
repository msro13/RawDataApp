// The eye stays in the captain's seat. Positive yaw looks right, positive
// pitch looks up. Scale changes the focal length, never the seat position.
export type Look = { yaw: number; pitch: number; zoom: number };
export const FORWARD: Look = { yaw: 9, pitch: -16, zoom: 1 };

const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export function focal(height: number, width: number, zoom: number) {
  // A taller field in portrait, so both the runway and the PFD fit.
  const degrees = clamp(90 - 16 * width / height, 58, 84);
  return height * zoom / (2 * Math.tan(degrees * Math.PI / 360));
}

export function drag(look: Look, dx: number, dy: number, f: number): Look {
  const degrees = 180 / (Math.PI * f);
  return {
    yaw: clamp(look.yaw - dx * degrees, -83, 85),
    pitch: clamp(look.pitch + dy * degrees, -72, 53),
    zoom: look.zoom,
  };
}

export function pinch(look: Look, before: number, after: number): Look {
  if (before < 1 || after < 1) return look;
  return { ...look, zoom: clamp(look.zoom * after / before, 0.8, 4) };
}
