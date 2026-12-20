// Build 82's A320 camera and panel coordinates, shared by the transparent
// cabin and the native instruments drawn in front of it.
export const PANEL_TILT = Math.atan(0.295);
const cos = Math.cos(PANEL_TILT), sin = Math.sin(PANEL_TILT);
export function deckLayout(w: number, h: number, wide: boolean, lean = 0) {
  const portrait = w < h;
  const eye = {
    x: (wide ? -0.084 : portrait ? -0.094 : -0.1) + lean,
    y: wide ? 0.206 : 0.208,
    z: wide ? 0.154 : portrait ? 0.127 : 0.114,
    focal: Math.min(w * (wide ? 1.11 : 1.43), h * (wide ? 0.85 : 1.08)),
    centre: 0,
  };
  function project(x: number, y: number, z: number) {
    const depth = eye.z + 0.5 + z + 0.295 * y, dy = y - eye.y;
    const scale = eye.focal / (cos * depth - sin * dy);
    return { x: w / 2 + (x - eye.x) * scale, y: eye.centre - (cos * dy + sin * depth) * scale, scale };
  }
  eye.centre = (wide ? 0.744 : portrait ? 0.865 : 0.905) * h - project(0, 0.0645, -0.455).y;
  function face(x: number, y: number, width: number, height: number, z = -0.455) {
    const p = project(x, y, z);
    return { left: p.x, top: p.y, width: width * p.scale, height: height * p.scale / cos };
  }
  const screen = (x: number) => face(x, 0.1041, 0.0428, 0.0398);
  return {
    eye, lip: project(eye.x, 0.159, -0.517).y,
    pfd: screen(-0.1553), nd: screen(-0.1068), firstOfficerNd: screen(0.0641), firstOfficerPfd: screen(0.1126),
    engines: face(-0.019, 0.1048, 0.0439, 0.0391), systems: face(-0.019, 0.0627, 0.0439, 0.0395),
    standby: face(-0.0421, 0.0873, 0.0177, 0.0171), gear: face(0.0304, 0.0675, 0.014, 0.0245),
    locks: face(0.0342, 0.1064, 0.015, 0.0068), brakes: face(0.0334, 0.099, 0.0162, 0.0085),
    fcu: face(-0.026, 0.1538, 0.052, 0.004, -0.517), glare: face(-0.15, 0.157, 0.3, 0.023, -0.517),
    baro: [-0.0648, 0.0571].map(x => face(x, 0.1511, 0.0077, 0.0036, -0.5175)),
    masters: [-0.09885, 0.09411].map(x => ({
      warn: face(x, 0.14886, 0.00474, 0.00454, -0.51907), caut: face(x, 0.14293, 0.00474, 0.00454, -0.51907),
    })),
  };
}
