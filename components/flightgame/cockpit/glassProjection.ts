import { Matrix4, type PerspectiveCamera, Vector3 } from "three";
import { type FlightFrame, NAV_SHARE } from "./a350Layout";

export const SIDE = 400;
export const centres = [620, 1423];
export const panelPose = [0, 1.239, -0.095, -13, 1024] as const;
export const panelScale = 0.00122;

// Map the two square instrument faces from CSS pixels to the same poster
// coordinates and depth as the WebGL configuration and profile strips.
const [x, y, z, tilt, centre] = panelPose;
const a350Pairs = centres.map(cx => new Matrix4().makeTranslation(x, y, z)
  .multiply(new Matrix4().makeRotationX(tilt * Math.PI / 180))
  .multiply(new Matrix4().makeScale(panelScale, panelScale, panelScale))
  .multiply(new Matrix4().makeTranslation(cx - centre - 153, -221, 5.2))
  .multiply(new Matrix4().makeScale(153 / SIDE, -154 / SIDE, 1)));
// Each display's own: PFD and ND outboard to inboard, the captain's then
// the first officer's.
const right = (plane: Matrix4, px: number) => plane.clone().multiply(new Matrix4().makeTranslation(px, 0, 0));
export const a350Faces = a350Pairs.flatMap(pair => [pair, right(pair, SIDE)]);

// Bring the pilot's glass forward in Flight. Place it in cabin coordinates so it
// tracks head movement and zoom with the rest of the cockpit. The right
// half of the two-display assembly is the primary flight instrument.
export function flightGlass(frame: FlightFrame, eye: readonly [number, number, number]) {
  const { w, h, centre, size, focal, top, pitch } = frame;
  const metres = 0.48 / focal;
  return new Matrix4().makeTranslation(...eye)
    .multiply(new Matrix4().makeRotationX(pitch * Math.PI / 180))
    .multiply(new Matrix4().makeTranslation(
      (centre - 1.5 * size - w / 2) * metres, (h / 2 - top) * metres, -0.48))
    .multiply(new Matrix4().makeScale(size * metres / SIDE, -size * metres / SIDE, 1));
}

// The first officer's displays and their housing, forward: where each of
// them floats, as Glass.tsx draws them.
export type FlightPair = { housing: Matrix4; nd: Matrix4; pfd: Matrix4 };
export function floatingPair(frame: FlightFrame, eye: readonly [number, number, number]): FlightPair {
  const housing = flightGlass(frame, eye);
  const nd = right(housing, SIDE * (1 - NAV_SHARE - frame.navGap)).multiply(new Matrix4().makeScale(NAV_SHARE, NAV_SHARE, 1));
  return { housing, nd, pfd: right(housing, SIDE) };
}
// Where they belong, on the panel, the housing across the two of them.
export function dockedPair(faces: readonly Matrix4[]): FlightPair {
  const [nd, pfd] = [faces[2], faces[3]];
  const across = new Vector3().setFromMatrixPosition(right(pfd, SIDE)).sub(new Vector3().setFromMatrixPosition(nd)).divideScalar(2 * SIDE);
  const housing = nd.clone();
  housing.elements.splice(0, 3, across.x, across.y, across.z);
  return { housing, nd, pfd };
}
// Part of the way from one place to another, every corner along its own
// straight line: 0 a, 1 b.
export function between(a: Matrix4, b: Matrix4, k: number): Matrix4 {
  const m = new Matrix4();
  m.elements = a.elements.map((v, i) => v + (b.elements[i] - v) * k) as typeof m.elements;
  return m;
}

// The point of a display's own pixels under a point of the screen, the
// display drawn by `transform`; null where the eye cannot see its plane.
export function pointOnGlass({ elements: m }: Matrix4, x: number, y: number): { u: number; v: number } | null {
  const a = m[0] - x * m[3], b = m[4] - x * m[7], c = x * m[15] - m[12];
  const d = m[1] - y * m[3], e = m[5] - y * m[7], f = y * m[15] - m[13];
  const det = a * e - b * d;
  if (Math.abs(det) < 1e-12) return null;
  const u = (c * e - b * f) / det, v = (a * f - c * d) / det;
  return u * m[3] + v * m[7] + m[15] > 0 ? { u, v } : null;
}

// Whether a tap there is on one of the pilot's two displays: forward, on
// any of their housing; on the panel, a finger's width round them.
const NEAR = 24; // px of the display's own
export function tapsPair(pair: Partial<Record<keyof FlightPair, Matrix4 | null>>, x: number, y: number, floating: boolean): boolean {
  const on = (m: Matrix4 | null | undefined, w: number, h: number, margin: number) => {
    const p = m && pointOnGlass(m, x, y);
    return !!p && p.u >= -margin && p.u <= w + margin && p.v >= -margin && p.v <= h + margin;
  };
  const strip = floating ? SIDE / NAV_SHARE : SIDE; // the settings under the ND
  return on(pair.pfd, SIDE, SIDE, NEAR) || on(pair.nd, SIDE, strip, NEAR);
}

export function projectGlass(head: PerspectiveCamera, w: number, h: number, plane: Matrix4) {
  // Retain homogeneous W for perspective, flatten depth for CSS compositing.
  const transform = new Matrix4().set(
    w / 2, 0, 0, w / 2,
    0, -h / 2, 0, h / 2,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ).multiply(head.projectionMatrix).multiply(head.matrixWorldInverse).multiply(plane);
  const m = transform.elements;
  if (m[15] + SIDE * m[3] + SIDE / 2 * m[7] <= 0) return null;
  m[2] = m[6] = m[14] = m[8] = m[9] = m[11] = 0;
  m[10] = 1;
  return transform;
}

// When looking straight at the display, let the browser rasterize its
// text at screen scale. Even a tiny perspective term forces a resampled
// 3D layer. Keep the full perspective matrix while looking around.
export function glassTransform({ elements: m }: Matrix4) {
  if (Math.abs(m[3]) + Math.abs(m[7]) < 1e-12 && m[15] > 0) {
    const affine = [m[0], m[1], m[4], m[5], m[12], m[13]];
    return "matrix(" + affine.map(v => Math.abs(v) < 1e-12 ? 0 : v / m[15]).join(",") + ")";
  }
  return "matrix3d(" + m.join(",") + ")";
}
