// The A350's thrust levers and flap lever, with the curved guides they move
// over, from the user's photos of the real ones (29 Dec 2026; they were a few
// boxes each in the source model, and slid along a flat track). Each lever
// turns about its shaft under the pedestal (a350Layout.ts). Millimetres from
// the shaft: x right, y aft, z up; the finished meshes are in metres, as the
// engine failure practice needs them to part the two thrust levers.
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, type Material, Matrix4, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from "three";

import { FLAP_GUIDE, flapTurn, leverOffsets, QUADRANT, THRUST_GRIP_R, thrustTurn } from "./a350Layout";
import type { Finishes } from "./finishes";
import type { Readings } from "./instruments";
import { hardware, type Hardware, type Point, type XYZ } from "./sideGeometry";

const PAINT = 0x7c919e, SLOT = 0x08090b, SEAM = 0x1b2229;
const BLACK = 0x060708, SATIN = 0x0b0c0e, RED = 0xd8281c, CHROME = 0xd4dbe0, STEEL = 0xa9bcc7;
const GLOW = 0.09; // the panels' own light, as the baked ones have it
const PANEL_Y = 0.594; // the pedestal's face
const ARM_X = 27.5; // each arm's middle, and its slot's
const CREASE = 0.62;
const UP = Math.PI / 2;

const levers = { gearDown: true, speedbrake: 0 };
const thrustAt = (thrust: number) => thrustTurn(leverOffsets({ ...levers, flaps: 0, thrust }).thrust);
const flapsAt = (flaps: number) => flapTurn(leverOffsets({ ...levers, thrust: 0, flaps }).flaps);

// From the side consoles' axes (sideGeometry.ts) to the deck's.
const TO_DECK = new Matrix4().makeRotationX(-UP).scale(new Vector3(0.001, 0.001, 0.001));

const circle = (r: number, z: number, n: number): XYZ[] =>
  Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), z]);
const turned = (h: Hardware, profile: Point[], ink: number, n = 40) => h.skin(profile.map(([z, r]) => circle(r, z, n)), ink);

// --- The guides --------------------------------------------------------------

// A guide's length from forward to aft, as angles and radii from the shaft.
type Station = { a: number; r: number; slot: boolean };
const polar = (y: number, z: number, slot = false): Station => ({ a: Math.atan2(y, z), r: Math.hypot(y, z), slot });
function curve(from: number, to: number, r: number, slot: readonly [number, number]): Station[] {
  const n = Math.ceil((to - from) / 0.045);
  const at = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  const ends = slot.filter((s) => s > from && s < to).flatMap((s) => [s - 1e-4, s + 1e-4]);
  return [...at, ...ends].sort((p, q) => p - q).map((a) => ({ a, r, slot: a > slot[0] && a < slot[1] }));
}
// Across it: the sides by the share of its height, the top by its depth.
type Side = readonly [x: number, share: number];
type Top = readonly [x: number, depth: number];
// `floor`: the pedestal's face; `least`: how far over it a slot's bottom is
// kept, clear of what is printed and let into it.
type Foot = { floor: number; least: number };
function across(h: Hardware, { floor, least }: Foot, length: Station[], line: Top[], ink: number) {
  h.skin(length.map((s) => line.map(([x, depth]): XYZ => {
    const r = s.slot ? Math.min(s.r, Math.max(s.r - depth, (floor + least) / Math.cos(s.a))) : s.r;
    return [x, r * Math.sin(s.a), r * Math.cos(s.a)];
  })), ink, false);
}
function flanks(h: Hardware, { floor }: Foot, length: Station[], side: Side[]) {
  const wall = (s: Station, [x, k]: Side, sign: number): XYZ => [sign * x, s.r * Math.sin(s.a), floor + (s.r * Math.cos(s.a) - floor) * k];
  h.skin(length.map((s) => side.map((p) => wall(s, p, -1))), PAINT, false);
  h.skin(length.map((s) => [...side].reverse().map((p) => wall(s, p, 1))), PAINT, false);
}

// A screw let into the paint, its slot at an angle; or a crossed one.
function screw(h: Hardware, x: number, y: number, z: number, crossed: boolean) {
  if (crossed) h.block(x, y, z, 11, 12, 0.25, 1.4, SEAM, 0.1);
  h.at(x, y, z, "Z", crossed ? 0.5 : -0.75, () => {
    turned(h, crossed ? [[0, 5], [1.4, 5], [2.3, 4.2], [2.6, 2.6]] : [[0, 4.9], [0.3, 4.9], [0.35, 4.2], [0.9, 4.1], [1.1, 3.7]], crossed ? STEEL : PAINT, 24);
    if (!crossed) turned(h, [[0, 5], [0.32, 4.9]], SEAM, 24);
    h.block(0, 0, crossed ? 2.45 : 0.95, 1.1, crossed ? 5.4 : 7.4, 0.25, 0.3, SEAM, 0);
    if (crossed) h.block(0, 0, 2.45, 5.4, 1.1, 0.25, 0.3, SEAM, 0);
  });
}

const lip = (x: number, out: number): Top[] => [[x + 0.9 * out, 0], [x + 0.25 * out, 0.25], [x, 0.9]];
const channel = (x: number, half: number, depth: number): Top[] => [[x - half, 0.9], [x - half, depth], [x + half, depth], [x + half, 0.9]];

const quadrant = (() => {
  const r = QUADRANT.r * 1000, foot = { floor: (PANEL_Y - QUADRANT.y) * 1000, least: 3.8 };
  const front = -118, ledge = foot.floor + 9;
  const a0 = Math.asin(front / r), a1 = 0.335;
  const crown = r * Math.cos(a0);
  const length = [
    polar(front - 1, foot.floor - 1),
    polar(front - 1, crown - 1.6),
    ...curve(a0, a1, r, [a0 + 0.02, a1 - 0.012]),
    ...([[100, 281.4], [101, 280], [102.4, 279.2], [104, ledge], [117, ledge], [119, ledge - 0.5], [120.2, ledge - 1.8], [120.6, foot.floor - 1]] as Point[]).map(([y, z]) => polar(y, z)),
  ];
  const from = length.findIndex((s) => s.slot), to = length.findLastIndex((s) => s.slot);
  const slots = (h: Hardware, part: Station[], ink: number) => [-ARM_X, ARM_X].forEach((x) => across(h, foot, part, channel(x, 7, 9), ink));
  return {
    paint(h: Hardware) {
      flanks(h, foot, length, [[78.4, 0], [78.2, 0.6], [77.4, 0.76], [75.4, 0.87], [71.5, 0.965], [68.5, 0.995], [66, 1]]);
      across(h, foot, length, [[-66, 0], ...lip(-34.5, -1)], PAINT);
      across(h, foot, length, [...lip(-20.5, 1).reverse(), [-6, 0], [-5.2, 1.1], [5.2, 1.1], [6, 0], ...lip(20.5, -1)], PAINT);
      across(h, foot, length, [...lip(34.5, 1).reverse(), [66, 0]], PAINT);
      slots(h, length.slice(0, from), PAINT);
      slots(h, length.slice(to + 1), PAINT);
      for (const s of [-1, 1]) {
        screw(h, s * 44, 110.6, ledge, false);
        screw(h, s * 60, 110.6, ledge, true);
      }
    },
    slots: (h: Hardware) => slots(h, length.slice(from - 1, to + 2), SLOT),
  };
})();

const flapGuide = (() => {
  const r = FLAP_GUIDE.r * 1000, foot = { floor: (PANEL_Y - FLAP_GUIDE.y) * 1000, least: 2 };
  const a0 = -0.555, a1 = 0.53;
  // The slot runs out through both ends.
  const end = (a: number, out: number): Station[] => {
    const y = r * Math.sin(a), z = r * Math.cos(a);
    return [polar(y + 0.9 * out, z - 0.7, true), polar(y + 1.5 * out, z - 2, true), polar(y + 1.8 * out, foot.floor - 1, true)];
  };
  const length = [...end(a0, -1).reverse(), ...curve(a0, a1, r, [-1, 1]), ...end(a1, 1)];
  return {
    paint(h: Hardware) {
      // Flared at the foot, as a moulding is.
      flanks(h, foot, length, [[37.4, 0], [36.2, 0.05], [34.6, 0.2], [33.2, 0.48], [32, 0.78], [30.8, 0.93], [29.2, 0.99], [27.4, 1]]);
      across(h, foot, length, [[-27.4, 0], ...lip(-8.5, -1)], PAINT);
      across(h, foot, length, [...lip(8.5, 1).reverse(), [27.4, 0]], PAINT);
    },
    slots: (h: Hardware) => across(h, foot, length, channel(0, 8.5, 11), SLOT),
  };
})();

// --- The levers, upright -----------------------------------------------------

function arms(h: Hardware) {
  const r = QUADRANT.r * 1000;
  for (const s of [-1, 1]) {
    // A broad sheath riding on the guide, over the narrow slot.
    h.loft(s * ARM_X, 0, [
      [r + 1.3, h.rounded(31, 23, 2.4)],
      [r + 2.4, h.rounded(33, 25, 2.8)],
      [r + 40, h.rounded(32.6, 24.4, 2.8)],
      [r + 80, h.rounded(32, 24, 2.8)],
    ], SATIN);
    // The A/THR disconnect pushbutton, at the outer end.
    h.at(0, 0, THRUST_GRIP_R * 1000, "Y", s * UP, () => turned(h, [[70, 7], [75.6, 7], [76.5, 6.4], [76.9, 5]], RED, 28));
  }
}
function barrels(h: Hardware) {
  for (const s of [-1, 1]) {
    h.at(0, 0, THRUST_GRIP_R * 1000, "Y", s * UP, () =>
      turned(h, [
        [2.2, 20], [2.8, 22.2], [3.5, 23.3], [4.6, 23.8], [6, 23.6], [6.8, 22.9], [7.2, 22.1], [8, 21.9],
        [18, 22], [30, 22.1], [42, 22], [49.6, 21.9], [50.4, 22.2], [50.9, 23.2], [52, 23.9], [53.6, 23.8], [54.6, 23], [55.2, 22.1],
        [57, 21.2], [63, 17.2], [70.4, 12.2], [71.6, 11], [72.2, 9.6], [72.3, 7.4],
      ], BLACK, 44));
  }
}

const oval = (w: number, d: number, z: number, n = 48, square = 2.5): XYZ[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n, c = Math.cos(t), s = Math.sin(t);
    return [(w / 2) * Math.sign(c) * Math.abs(c) ** (2 / square), (d / 2) * Math.sign(s) * Math.abs(s) ** (2 / square), z];
  });
function flapStem(h: Hardware) {
  const r = FLAP_GUIDE.r * 1000;
  h.block(0, 0, r - 12, 10, 9, 22, 2, SATIN);
  // The gate's crosspiece, its ends turned up.
  h.block(0, 0, r + 2, 23, 9, 3, 3, SATIN);
  for (const s of [-1, 1]) h.block(s * 11.6, 0, r + 2.4, 5, 7.5, 4.6, 2, SATIN);
  turned(h, [[r + 4, 8], [r + 6, 6.6], [r + 16, 6.4], [r + 17, 8.6], [r + 18, 9.4], [r + 36, 9.6], [r + 37.4, 8.8], [r + 41, 8.6]], SATIN, 28);
  h.skin([oval(57.4, 27.4, r + 50.8), oval(58.2, 28.2, r + 51.1), oval(58.2, 28.2, r + 51.7), oval(57.4, 27.4, r + 52)], CHROME);
}
function flapHandle(h: Hardware) {
  const z = FLAP_GUIDE.r * 1000 + 37;
  // Broad and flat, its crown and its underside meeting at the bright trim.
  const rings: [number, number, number][] = [
    [18, 14.5, 0], [32, 17, 0.6], [44, 19.8, 2.6], [51.5, 22.8, 6], [55.8, 25.8, 10], [57.2, 27.2, 13], [57.4, 27.4, 14.4],
    [57.2, 27.2, 15.6], [55.4, 26.4, 18.4], [51.4, 24.6, 21], [44.6, 21.6, 23.4], [35, 17.4, 25.3], [23, 11.8, 26.6], [10, 5.4, 27.2], [3, 1.6, 27.3],
  ];
  h.skin(rings.map(([w, d, up]) => oval(w, d, z + up)), BLACK);
}

// --- What is printed on the guides -------------------------------------------

function prints() {
  const W = 512, H = 256, PX = 44;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#f2f7fa";
  c.fillRect(W - 12, 0, 12, 12);
  c.font = `600 ${PX}px "Helvetica Neue", Arial, sans-serif`;
  c.textBaseline = "middle";
  const known = new Map<string, { u: number; v: number; w: number }>();
  let x = 4, y = 4;
  const written = (text: string) => {
    const old = known.get(text);
    if (old) return old;
    const w = Math.ceil(c.measureText(text).width) + 4;
    if (x + w > W - 16) [x, y] = [4, y + PX + 8];
    c.fillText(text, x + 2, y + PX / 2 + 2);
    const o = { u: x, v: y, w };
    known.set(text, o);
    x += w + 4;
    return o;
  };
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], index: number[] = [];
  // Laid on a guide `r` from its shaft: x and angles, from its forward left.
  let place = { x: 0, y: 0, z: 0 };
  const lay = (r: number, x0: number, x1: number, a0: number, a1: number, [u0, u1, v0, v1]: readonly number[]) => {
    const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 0.05));
    const start = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      for (const j of [0, 1]) {
        pos.push(place.x + (j ? x1 : x0) / 1000, place.y + ((r + 0.3) * Math.cos(a)) / 1000, place.z + ((r + 0.3) * Math.sin(a)) / 1000);
        nor.push(0, Math.cos(a), Math.sin(a));
        uv.push((j ? u1 : u0) / W, 1 - (v0 + ((v1 - v0) * i) / n) / H);
      }
      if (i) index.push(start + 2 * i - 2, start + 2 * i, start + 2 * i - 1, start + 2 * i - 1, start + 2 * i, start + 2 * i + 1);
    }
  };
  const ink = [W - 8, W - 4, 4, 8];
  return {
    // Which shaft the next are laid round.
    on: (at: { x?: number; y: number; z: number }) => void (place = { x: 0, ...at }),
    line: (r: number, x0: number, x1: number, a0: number, a1: number) => lay(r, x0, x1, a0, a1, ink),
    // `mm` tall, about its middle.
    text(r: number, text: string, x: number, a: number, mm: number) {
      const { u, v, w } = written(text);
      const wide = (w / PX) * mm;
      const tall = (mm * (PX + 4)) / PX / r;
      lay(r, x - wide / 2, x + wide / 2, a - tall / 2, a + tall / 2, [u, u + w, v, v + PX + 4]);
    },
    geometry() {
      const g = new BufferGeometry();
      for (const [name, list, n] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
      g.setIndex(index);
      for (const list of [pos, nor, uv, index]) list.length = 0;
      return g;
    },
    map() {
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 8;
      return map;
    },
  };
}
type Prints = ReturnType<typeof prints>;

// The gates, at the levers' own places at them.
const CL = 25 / 45, FLX = 35 / 45;
function thrustMarks(p: Prints) {
  const r = QUADRANT.r * 1000;
  const thin = 0.3 / r;
  p.on(QUADRANT);
  for (const s of [-1, 1]) {
    for (const [name, t] of [["TO GA", 1], ["FLX", FLX], ["CL", CL], ["0", 0]] as const) {
      const a = thrustAt(t);
      p.line(r, ...order(s * 36, s * 45.5), a - thin, a + thin);
      p.text(r, name, s * 56, a, 5);
    }
    // A/THR is active between them.
    const [from, to] = [thrustAt(CL) + 0.024, thrustAt(0) - 0.024], mid = (from + to) / 2;
    p.line(r, s * 56 - 0.3, s * 56 + 0.3, from, mid - 0.045);
    p.line(r, s * 56 - 0.3, s * 56 + 0.3, mid + 0.045, to);
    [..."A/THR"].forEach((letter, i) => p.text(r, letter, s * 56, mid + (i - 2) * 0.0165, 4.6));
    p.text(r, "REV", s * 56, thrustAt(-1) + 0.004, 5);
  }
}
const order = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
function flapMarks(p: Prints) {
  const r = FLAP_GUIDE.r * 1000;
  const thin = 0.28 / r;
  p.on(FLAP_GUIDE);
  for (const s of [-1, 1]) {
    p.line(r, s * 11.4 - 0.28, s * 11.4 + 0.28, flapsAt(0) - thin, flapsAt(4) + thin);
    ["0", "1", "2", "3", "FULL"].forEach((name, i) => {
      const a = flapsAt(i);
      p.line(r, ...order(s * 11.4, s * 14.8), a - thin, a + thin);
      p.text(r, name, s * (i === 4 ? 21.3 : 18.8), a, i === 4 ? 4.3 : 5.2);
    });
  }
}

// -----------------------------------------------------------------------------

export function a350Levers(f: Finishes) {
  const made: BufferGeometry[] = [];
  const mesh = (to: Group, material: Material, g: BufferGeometry, renderOrder = 0) => {
    made.push(g);
    const m = new Mesh(g, material);
    m.renderOrder = renderOrder;
    to.add(m);
  };
  const solid = (...build: ((h: Hardware) => void)[]) => {
    const h = hardware();
    for (const b of build) b(h);
    return h.finished(CREASE).applyMatrix4(TO_DECK);
  };
  // Both guides in one, where they stand on the pedestal.
  const standing = (part: "paint" | "slots") => solid((h) => {
    h.at(0, QUADRANT.z * 1000, QUADRANT.y * 1000, "Z", 0, () => quadrant[part](h));
    h.at(FLAP_GUIDE.x * 1000, FLAP_GUIDE.z * 1000, FLAP_GUIDE.y * 1000, "Z", 0, () => flapGuide[part](h));
  });
  const p = prints();
  // A soft shadow that goes with a lever, over the guide and its marks.
  const dusk = (r: number, spans: [number, number][], a: number) => {
    for (const [x0, x1] of spans) p.line(r + 0.15, x0, x1, -a, a);
    const g = p.geometry();
    const uv = g.getAttribute("uv"), each = uv.count / spans.length;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, i % 2, Math.floor((i % each) / 2) / (each / 2 - 1));
    return g;
  };

  const fixed = new Group(), thrust = new Group(), flaps = new Group();
  thrust.position.set(0, QUADRANT.y, QUADRANT.z);
  flaps.position.set(FLAP_GUIDE.x, FLAP_GUIDE.y, FLAP_GUIDE.z);
  const paint = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, metalness: 0.1, roughness: 0.51, emissive: PAINT, emissiveIntensity: GLOW });
  mesh(fixed, paint, standing("paint"));
  mesh(fixed, f.matt, standing("slots"));
  mesh(thrust, f.matt, solid(arms));
  mesh(thrust, f.gloss, solid(barrels));
  mesh(flaps, f.matt, solid(flapStem));
  mesh(flaps, f.gloss, solid(flapHandle));
  mesh(thrust, f.shadow, dusk(QUADRANT.r * 1000, [[-58, -1], [1, 58]], 0.105), 2);
  mesh(flaps, f.shadow, dusk(FLAP_GUIDE.r * 1000, [[-31, 31]], 0.2), 2);
  thrustMarks(p);
  flapMarks(p);
  const marks = p.geometry();
  const map = p.map();
  const ink = new MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.6, side: DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: GLOW });
  mesh(fixed, ink, marks, 1);

  return {
    fixed,
    thrust,
    flaps,
    show(d: Pick<Readings, "thrust" | "flaps">) {
      thrust.rotation.x = thrustAt(d.thrust);
      flaps.rotation.x = flapsAt(d.flaps);
    },
    dispose() {
      for (const g of made) g.dispose();
      ink.dispose();
      paint.dispose();
      map.dispose();
    },
  };
}
