import { Matrix4, type PerspectiveCamera } from "three";
import { stations, type FlightFrame } from "./a350Layout";

export const SIDE = 400;
export const centres = [620, 1423];
export const panelPose = [0, 1.239, -0.095, -13, 1024] as const;
export const panelScale = 0.00122;

// Map the two square instrument faces from CSS pixels to the same poster
// coordinates and depth as the WebGL configuration and profile strips.
const [x, y, z, tilt, centre] = panelPose;
const faces = centres.map(cx => new Matrix4().makeTranslation(x, y, z)
  .multiply(new Matrix4().makeRotationX(tilt * Math.PI / 180))
  .multiply(new Matrix4().makeScale(panelScale, panelScale, panelScale))
  .multiply(new Matrix4().makeTranslation(cx - centre - 153, -221, 5.2))
  .multiply(new Matrix4().makeScale(153 / SIDE, -154 / SIDE, 1)));

// Bring the FO glass forward in Flight. Place it in cabin coordinates so it
// tracks head movement and zoom with the rest of the cockpit. The right
// half of the two-display assembly is the primary flight instrument.
export function flightGlass(frame: FlightFrame) {
  const { w, h, centre, size, focal, top, pitch } = frame;
  const metres = 0.48 / focal;
  return new Matrix4().makeTranslation(...stations.Flight.eye)
    .multiply(new Matrix4().makeRotationX(pitch * Math.PI / 180))
    .multiply(new Matrix4().makeTranslation(
      (centre - 1.5 * size - w / 2) * metres, (h / 2 - top) * metres, -0.48))
    .multiply(new Matrix4().makeScale(size * metres / SIDE, -size * metres / SIDE, 1));
}

export function projectGlass(head: PerspectiveCamera, w: number, h: number, index: number, flight?: Matrix4) {
  // Retain homogeneous W for perspective, flatten depth for CSS compositing.
  const transform = new Matrix4().set(
    w / 2, 0, 0, w / 2,
    0, -h / 2, 0, h / 2,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ).multiply(head.projectionMatrix).multiply(head.matrixWorldInverse).multiply(index === 1 && flight ? flight : faces[index]);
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
