// The Airbus sidestick, its boot and the nosewheel's tiller, on both
// flight decks' side consoles (sides.ts, a320Shell.ts). Millimetres in the
// hardware's frame: x outboard, y aft, z up. The sidestick is from the
// user's photo of an A350's (29 Dec 2026).
import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";

import type { Hardware, Point, XYZ } from "./sideGeometry";

const light = 0x9aafbf,
  trim = 0x405669,
  shade = 0x293d50,
  black = 0x111921,
  grip = 0x202935,
  silver = 0xbfced5,
  gloss = 0x060708,
  satin = 0x0d0f11,
  red = 0xe0281e,
  boot = 0x55626d,
  valley = 0x20282f;

// --- The sidestick -----------------------------------------------------------

export const HINGE = 67; // its joint, over the console
const RING = 48; // the corners of each of the grip's sections
const LEAN = 0.62; // the slope of the plate on its head
const RIDGE = [0.45, -0.893] as const; // and the way up it: forward, a little outboard

// The six-sided plate's outline as radii, its corners rounded.
function plateRadius(t: number) {
  const corners: Point[] = [[25, -7], [25, 7], [9, 18.5], [-13, 18.5], [-25, 7], [-25, -7], [-9, -18.5], [13, -18.5]];
  const at = (a: number) => {
    const [x, y] = [Math.cos(a), Math.sin(a)];
    let r = Infinity;
    corners.forEach(([x0, y0], i) => {
      const [x1, y1] = corners[(i + 1) % corners.length];
      const [nx, ny] = [y1 - y0, x0 - x1];
      const across = nx * x + ny * y;
      if (across > 1e-9) r = Math.min(r, (nx * x0 + ny * y0) / across);
    });
    return r;
  };
  let sum = 0;
  for (let i = -3; i <= 3; i++) sum += at(t + i * 0.055);
  return sum / 7;
}

// The grip's sections from its foot to its head: height, middle, half its
// width and depth, how far the thumb's shelf stands out of it forward and
// inboard, its slope, and how much of the plate's outline it has taken.
type Section = { z: number; x: number; y: number; w: number; d: number; shelf: number; lean: number; plate: number };
const section = (z: number, x: number, y: number, w: number, d: number, shelf = 0, lean = 0, plate = 0): Section => ({ z, x, y, w, d, shelf, lean, plate });
const SECTIONS: Section[] = [
  section(69.6, 0, 0, 32, 33.5),
  section(70.4, 0, 0, 28, 29.5),
  section(73, 0, 0, 24.4, 26),
  section(79, 0, -0.2, 22, 23.8),
  section(94, 0, -1.4, 20.6, 22.4),
  section(118, 0, -4.4, 20, 21.8),
  section(138, 0, -7.6, 20, 21.8, 1.5),
  section(150, 0, -9.8, 20.2, 22, 8),
  section(161, 0, -11.4, 20.6, 22.2, 19),
  section(171, 0, -12.6, 21, 22.4, 27, 0.05),
  section(181, 0, -13.2, 21.4, 22.6, 29.5, 0.12),
  section(190, 0, -13.4, 21.6, 22.6, 26.5, 0.23, 0.12),
  section(198, 0, -13.2, 21.6, 22.6, 18.5, 0.37, 0.35),
  section(204.5, 0, -12.8, 21.4, 22.6, 9.5, 0.5, 0.68),
  section(209, 0, -12.4, 21.2, 22.6, 2.5, LEAN, 0.95),
];
const TOP: Section = { ...SECTIONS[SECTIONS.length - 1], z: 211.4, shelf: 0, plate: 1 };
const SHELF = (-136 * Math.PI) / 180; // forward and inboard, under the thumb

function onSection(s: Section, t: number, grow = 1): XYZ {
  const away = Math.atan2(Math.sin(t - SHELF), Math.cos(t - SHELF));
  const body = (s.w * s.d) / Math.hypot(s.d * Math.cos(t), s.w * Math.sin(t)) + s.shelf * Math.exp(-(Math.abs(away / 0.56) ** 2.5));
  const r = grow * (s.plate ? body + (plateRadius(t - Math.atan2(RIDGE[1], RIDGE[0])) - body) * s.plate : body);
  const [u, v] = [r * Math.cos(t), r * Math.sin(t)];
  return [s.x + u, s.y + v, s.z + s.lean * (u * RIDGE[0] + v * RIDGE[1])];
}
// Between two of them, as a curve through all.
function between(k: number): Section {
  const n = SECTIONS.length - 1;
  const i = Math.min(n - 1, Math.floor(k)), f = k - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((j) => SECTIONS[Math.max(0, Math.min(n, i + j))]);
  const out = { ...b };
  for (const key of Object.keys(out) as (keyof Section)[]) {
    const m0 = (c[key] - a[key]) / 2, m1 = (d[key] - b[key]) / 2;
    out[key] = b[key] + f * m0 + f * f * (3 * (c[key] - b[key]) - 2 * m0 - m1) + f ** 3 * (2 * (b[key] - c[key]) + m0 + m1);
  }
  return out;
}
const around = (s: Section, grow = 1) => Array.from({ length: RING }, (_, i) => onSection(s, (2 * Math.PI * i) / RING, grow));

// The takeover pushbutton, on the shelf's upper face: where, and which way
// it looks, in the grip's own millimetres.
const BUTTON = (() => {
  const k = 11.35, t = SHELF + -0.12, e = 0.02;
  const at = new Vector3(...onSection(between(k), t));
  const up = new Vector3(...onSection(between(k + e), t)).sub(at);
  const on = new Vector3(...onSection(between(k), t + e)).sub(at);
  return { at, out: on.cross(up).normalize() };
})();
// Its face, from the joint: outboard, up and aft.
export const TAKEOVER_AT = [BUTTON.at.x + 5 * BUTTON.out.x, BUTTON.at.z + 5 * BUTTON.out.z - HINGE, BUTTON.at.y + 5 * BUTTON.out.y] as const;

const slab = (w: number, d: number, r: number, z: number, n = 9): XYZ[] =>
  Array.from({ length: 4 * n }, (_, i) => {
    const q = Math.floor(i / n), t = ((q + (i % n) / (n - 1)) * Math.PI) / 2;
    return [(q === 0 || q === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(t), (q < 2 ? 1 : -1) * (d / 2 - r) + r * Math.sin(t), z];
  });

// The boot's folds, from the console up: each leans further with the stick.
const FOLDS = [
  { w: 164, d: 178, z: 7, lean: 0 },
  { w: 146, d: 160, z: 21.5, lean: 0.24 },
  { w: 130, d: 144, z: 35.5, lean: 0.48 },
  { w: 115, d: 129, z: 49, lean: 0.76 },
] as const;
export const FOLD_LEANS = FOLDS.map((f) => f.lean);

export function stickParts({ at, skin, block, disc, spindle, append }: Hardware, legend: () => void) {
  function tube(points: XYZ[], r: number, color: number, closed = false) {
    const curve = new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      closed,
    );
    append(new TubeGeometry(curve, Math.max(12, points.length * 4), r, 10, closed), color);
  }
  function bolt(x: number, y: number, z: number) {
    disc(x, y, z, 3.8, 1.3, trim);
    disc(x, y, z + 1, 3, 1.3, light);
    block(x, y, z + 2.25, 4.7, 0.8, 0.3, 0.3, shade);
  }
  function corners(x: number, y: number, z: number, w: number, d: number) {
    for (const i of [-1, 1]) for (const j of [-1, 1]) bolt(x + (i * w) / 2, y + (j * d) / 2, z);
  }
  // What of it stays on the console.
  function sidestick() {
    block(0, 0, 0, 150, 166, 5, 21, shade);
  }
  // One fold of the boot, about the joint.
  function fold(i: number) {
    const { w, d, z } = FOLDS[i];
    const lip = (by: number, up: number, r = 24) => slab(w - by, d - by, r, z + up - HINGE);
    // Dark where it turns in under itself, down to the fold below.
    skin([lip(46, -9, 12), lip(20, -6.5, 18), lip(7, -2.4, 22), lip(3, -1.2, 23)], valley, true, false);
    skin([lip(3, -1.2, 23), lip(0.8, -0.2), lip(0, 1.2), lip(0.5, 2.7), lip(2, 3.8, 23), lip(4.6, 4.3, 22), lip(12, 5.2, 20), lip(26, 7.4, 16)], boot, true, false);
    skin([lip(26, 7.4, 16), lip(44, 11.4, 12)], i === 3 ? boot : valley);
  }
  function tilted(at3: Vector3, out: Vector3, build: () => void) {
    at(at3.x, at3.y, at3.z, "Z", Math.atan2(out.y, out.x), () => at(0, 0, 0, "Y", Math.acos(out.z), build));
  }
  const turned = (profile: Point[], ink: number, n = 28) =>
    skin(profile.map(([z, r]) => Array.from({ length: n }, (_, i): XYZ => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), z])), ink);
  // The grip about its joint: updating the flight controls then only
  // requires rotating this child of the console. The polished parts, then
  // what is let into them.
  function gripGeometry() {
    at(0, 0, -HINGE, "Z", 0, () => {
      // Its flange, on the boot's top.
      skin([slab(74, 82, 8, 61.6), slab(80, 88, 10, 62.4), slab(82, 90, 11, 64.2), slab(81.4, 89.4, 11, 66), slab(79, 87, 10, 67.4), slab(74, 82, 9, 68.4), slab(60, 66, 9, 69.4)], gloss);
      const rings: XYZ[][] = [];
      for (let k = 0; k < SECTIONS.length - 1; k += k < 4 ? 0.5 : 0.25) rings.push(around(between(k)));
      const top = SECTIONS[SECTIONS.length - 1];
      rings.push(around(top), around({ ...TOP, z: 210.6 }, 0.992), around(TOP, 0.965), around({ ...TOP, z: 211.6 }, 0.93), around({ ...TOP, z: 211.2 }, 0.905), around({ ...TOP, z: 210.2 }, 0.895));
      skin(rings, gloss);
    });
  }
  function gripFittings() {
    at(0, 0, -HINGE, "Z", 0, () => {
      // The plate let into its head, satin so as not to mirror a window
      // whole, and its two screws.
      const raised = (z: number, grow: number) => around({ ...TOP, z }, grow);
      skin([raised(209.6, 0.865), raised(211, 0.865), raised(211.5, 0.85)], satin);
      const n = new Vector3(-LEAN * RIDGE[0], -LEAN * RIDGE[1], 1).normalize();
      for (const s of [-1, 1]) {
        const p = new Vector3(TOP.x + s * 17 * RIDGE[0], TOP.y + s * 17 * RIDGE[1], 211.5 + s * 17 * LEAN);
        tilted(p, n, () => {
          turned([[-0.6, 3.5], [0.35, 3.5], [0.6, 3.1], [0.7, 2]], 0x8f9ba4, 20);
          for (const [w, d] of [[3.6, 0.8], [0.8, 3.6]]) block(0, 0, 0.62, w, d, 0.2, 0.2, black, 0);
        });
      }
      // The red takeover pushbutton in its collar.
      tilted(BUTTON.at, BUTTON.out, () => {
        turned([[-5, 8.6], [0.6, 8.6], [1.2, 8], [1.2, 6.9], [-1, 6.7]], satin);
        turned([[-3, 6.1], [4.4, 6.1], [5.4, 5.6], [5.9, 4.4], [6, 2.4]], red);
      });
      // The radio's trigger, under the first finger.
      skin([[126, 9, 5], [129, 12, 8], [138, 13, 10], [147, 12.4, 9], [151, 9.4, 5]].map(([z, w, d]) =>
        slab(w, d, Math.min(w, d) / 2.4, z, 5).map(([x, y, h]): XYZ => [x + 3, y - 27 - (z - 126) * 0.2, h])), satin);
    });
  }
  function tiller() {
    disc(0, 0, 0, 71, 3, trim);
    disc(0, 0, 3, 66, 4, shade);
    for (let i = -6; i <= 6; i++) at(0, 0, 7, "Z", i * 0.2, () => block(0, 58, 0, 1.7, i % 3 ? 6 : 11, 1, 0.4, silver));
    spindle(
      0,
      0,
      7,
      [
        [0, 42],
        [12, 38],
        [23, 28],
        [28, 49],
        [37, 47],
        [42, 34],
      ],
      grip,
    );
    disc(0, 0, 49, 24, 5, black);
    legend();
    tube(
      [
        [-32, 0, 34],
        [-65, -7, 45],
        [-78, -42, 58],
        [-46, -70, 62],
        [0, -78, 62],
        [46, -70, 62],
        [78, -42, 58],
        [65, -7, 45],
        [32, 0, 34],
      ],
      13,
      grip,
    );
  }
  return { tube, bolt, corners, sidestick, fold, gripGeometry, gripFittings, tiller };
}
