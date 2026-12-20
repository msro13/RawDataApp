import { Matrix4, type PerspectiveCamera } from "three";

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

export function projectGlass(head: PerspectiveCamera, w: number, h: number, index: number) {
  // Retain homogeneous W for perspective, flatten depth for CSS compositing.
  const transform = new Matrix4().set(
    w / 2, 0, 0, w / 2,
    0, -h / 2, 0, h / 2,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ).multiply(head.projectionMatrix).multiply(head.matrixWorldInverse).multiply(faces[index]);
  const m = transform.elements;
  if (m[15] + SIDE * m[3] + SIDE / 2 * m[7] <= 0) return null;
  m[2] = m[6] = m[14] = m[8] = m[9] = m[11] = 0;
  m[10] = 1;
  return transform;
}
