import type { Rain } from "../setup/conditions";

// The windshield, both renderers and the mixer share this clock. A cycle
// is an outward stroke, a return and (on intermittent) a pause at park.
export const WIPERS = {
  light:  { stroke: 0.76, period: 3.8, density: 0.36, gain: 0.21 },
  steady: { stroke: 0.68, period: 1.36, density: 0.68, gain: 0.38 },
  heavy:  { stroke: 0.48, period: 0.96, density: 1, gain: 0.56 },
};
export type Wet = Exclude<Rain, "off">;

export const PARK = 0.115;
export const ARC = 1.76;

export function sweepAt(rain: Wet, seconds: number) {
  const { stroke, period, density } = WIPERS[rain];
  const phase = seconds % period;
  const travel = Math.min(2, phase / stroke);
  const angle = PARK + ARC * (0.5 - 0.5 * Math.cos(Math.PI * travel));
  return { phase, angle, travel, stroke, period, density };
}

// Invert the crank motion at the drop's angle. The last pass at a point
// depends on both strokes, including the return of the previous cycle.
export function sinceWipe(s: ReturnType<typeof sweepAt>, angle: number) {
  if (angle < PARK || angle > PARK + ARC) return Infinity;
  const out = Math.acos(1 - 2 * (angle - PARK) / ARC) * s.stroke / Math.PI;
  const back = 2 * s.stroke - out;
  return s.phase - (s.phase >= back ? back : s.phase >= out ? out : back - s.period);
}

export function bladeGeometry(width: number, bottom: number) {
  const span = Math.hypot(0.56 * width, 0.76 * bottom);
  return { x: 0.74 * width, y: bottom + 0.11 * width, inner: 0.15 * width, outer: span };
}
