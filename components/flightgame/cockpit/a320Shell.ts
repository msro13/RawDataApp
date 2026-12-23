// What the user's A320 model leaves out, built round it in its own
// proportions: the windows' frames, the lining and the floor, the side
// consoles with their sidesticks and nosewheel tillers, the seats, the
// pedals, the flap lever and the landing gear panel's lever. Metres in the
// cockpit's frame (x right, y up from the floor, z aft).
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from "three";

import { GEAR_FACE } from "./a320Displays";
import { BLACK, FRAME, PANEL } from "./a320Fittings";
import { cutouts, type Kit, panelFrame } from "./a320Kit";
import { a320Levers } from "./a320Layout";
import type { Hardware } from "./sideGeometry";
import { stickParts } from "./stick";

type P = readonly [number, number, number];
const LINING = 0xa9b2b8, TRIM = 0x7b8892, POST = 0x5b6770, FLOOR = 0x2b3036, SEAT = 0x39495c, LEATHER = 0x4a5c70, SHELL = 0x9aa4ab, DARK = 0x1b1f23, STEEL = 0xb4bdc3;

// The right-hand windows' corners, lower and upper: the centre post, the
// windshield's aft post, the sliding window's, the aft window's.
export const WINDOWS: readonly (readonly [P, P])[] = [
  [[0, 0.97, -0.62], [0, 1.44, -0.12]],
  [[0.86, 0.94, -0.3], [0.68, 1.45, 0.06]],
  [[1.19, 0.92, 0.3], [0.95, 1.44, 0.42]],
  [[1.23, 0.95, 0.86], [0.99, 1.4, 0.86]],
];
const AFT = 1.55; // the cockpit door's bulkhead
const mirror = (p: P, s: number): P => [p[0] * s, p[1], p[2]];

function facets() {
  const pos: number[] = [], col: number[] = [];
  const ink = new Color();
  // Corners in order round the face; the inside is drawn (two-sided).
  function face(color: number, ...c: P[]) {
    ink.setHex(color);
    for (let i = 1; i < c.length - 1; i++) for (const p of [c[0], c[i], c[i + 1]]) {
      pos.push(...p);
      col.push(ink.r, ink.g, ink.b);
    }
  }
  const both = (color: number, ...c: P[]) => {
    for (const s of [1, -1]) face(color, ...c.map((p) => mirror(p, s)));
  };
  // A post between two points, w across and d deep, its broad face toward
  // the crew's heads.
  function post(a: P, b: P, w: number, d: number, color: number) {
    const from = new Vector3(...a), to = new Vector3(...b);
    const along = to.clone().sub(from).normalize();
    const inward = new Vector3(0, 1.2, 0.65).sub(from.clone().add(to).multiplyScalar(0.5));
    inward.addScaledVector(along, -inward.dot(along)).normalize();
    const side = new Vector3().crossVectors(along, inward);
    const ring = (o: Vector3) => ([[-1, 0], [1, 0], [0.62, 1], [-0.62, 1]] as const).map(([s, i]): P => {
      const p = o.clone().addScaledVector(side, (s * w) / 2).addScaledVector(inward, i * d);
      return [p.x, p.y, p.z];
    });
    const p = ring(from), q = ring(to);
    for (let i = 0; i < 4; i++) face(color, p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]);
  }
  return {
    face, both, post,
    geometry() {
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    },
  };
}

export function lining() {
  const f = facets();
  const [c, a, b, aft] = WINDOWS;
  // The frames: posts, then the rails under and over the glass.
  f.post(c[0], c[1], 0.055, 0.035, POST);
  for (const s of [1, -1]) {
    for (const [lo, up] of [a, b, aft]) f.post(mirror(lo, s), mirror(up, s), 0.075, 0.035, POST);
    for (let i = 0; i < 3; i++) for (const end of [0, 1]) f.post(mirror(WINDOWS[i][end], s), mirror(WINDOWS[i + 1][end], s), 0.05, 0.03, POST);
  }
  // Below the glass: to the glareshield's front edge, then down the side.
  f.both(TRIM, c[0], a[0], [1.02, 0.78, -0.42], [0, 0.85, -0.42]);
  f.both(TRIM, a[0], b[0], [1.26, 0.9, 0.06], [1.24, 0.77, -0.42], [1.02, 0.78, -0.42]);
  f.both(LINING, b[0], aft[0], [1.24, 0.47, 0.87], [1.24, 0.47, 0.06], [1.26, 0.9, 0.06]);
  f.both(TRIM, [1.24, 0.47, 0.06], [1.26, 0.9, 0.06], [1.24, 0.77, -0.42], [1.24, 0, -0.42], [1.24, 0, 0.06]);
  // Under the glareshield, back to the display units.
  f.both(DARK, [0, 0.85, -0.42], [1.24, 0.77, -0.42], [1.265, 0.86, 0.06], [0.8, 0.87, -0.02], [0, 0.87, -0.14]);
  // Aft of the windows, to the bulkhead.
  f.both(LINING, aft[0], aft[1], [0.99, 1.42, AFT], [1.24, 0.95, AFT]);
  f.both(LINING, aft[0], [1.24, 0.95, AFT], [1.24, 0.47, AFT], [1.24, 0.47, 0.86]);
  // The ceiling, round the overhead panel's edge.
  const o: P[] = [[0.33, 1.335, 0.27], [0.33, 1.57, 0.89]];
  f.face(LINING, mirror(o[0], -1), o[0], [0.3, 1.46, -0.02], [-0.3, 1.46, -0.02]);
  f.face(LINING, c[1], [0.3, 1.46, -0.02], [-0.3, 1.46, -0.02]);
  f.both(LINING, c[1], a[1], [0.3, 1.46, -0.02]);
  // Over the overhead panel's cut corners.
  f.face(TRIM, mirror(o[0], -1), o[0], [0.33, 1.6, 0.89], [-0.33, 1.6, 0.89]);
  f.both(TRIM, o[0], o[1], [0.33, 1.6, 0.89]);
  f.face(TRIM, mirror(o[1], -1), o[1], [0.33, 1.6, 0.89], [-0.33, 1.6, 0.89]);
  f.both(LINING, a[1], b[1], o[0], [0.3, 1.46, -0.02]);
  f.both(LINING, b[1], aft[1], o[1], o[0]);
  f.both(LINING, aft[1], [0.99, 1.42, AFT], [0.33, 1.6, AFT], o[1]);
  f.face(LINING, mirror(o[1], -1), o[1], [0.33, 1.6, AFT], [-0.33, 1.6, AFT]);
  // The floor, the footwells' front and the bulkhead with its door.
  f.face(FLOOR, [-1.27, 0, -0.42], [1.27, 0, -0.42], [1.27, 0, AFT], [-1.27, 0, AFT]);
  f.face(DARK, [-1.24, 0, -0.42], [1.24, 0, -0.42], [1.24, 0.8, -0.42], [-1.24, 0.8, -0.42]);
  f.face(LINING, [-1.24, 0, AFT], [1.24, 0, AFT], [1.24, 0.95, AFT], [0.99, 1.42, AFT], [0.33, 1.6, AFT], [-0.33, 1.6, AFT], [-0.99, 1.42, AFT], [-1.24, 0.95, AFT]);
  f.face(TRIM, [-0.3, 0, AFT - 0.01], [0.3, 0, AFT - 0.01], [0.3, 1.5, AFT - 0.01], [-0.3, 1.5, AFT - 0.01]);
  return f.geometry();
}

// The side hardware's frame (sideGeometry.ts: outboard, aft, up, mm) at a
// point, mirrored on the captain's side.
const deck = (sign: number, x: number, y: number, z: number) =>
  new Matrix4().set(sign * 0.001, 0, 0, sign * x, 0, 0, 0.001, y, 0, -0.001, 0, z, 0, 0, 0, 1);

const CONSOLE_Y = 0.482; // the model's side consoles' tops
export const STICK = [1.0, CONSOLE_Y, 0.44] as const;
export const SEAT_X = 0.53;

function sideConsole(k: Kit, sign: number) {
  const at = deck(sign, 0, CONSOLE_Y, 0);
  k.solids(at, (h) => {
    const { block } = h;
    // On from the model's console (its aft edge at z 435) to the bulkhead.
    block(1012, 985, -482, 456, 1096, 476, 6, FRAME, 2);
    block(1012, 985, -6, 452, 1090, 7, 8, PANEL, 1.5);
    // The model's own console is bare: its top plate, the stick's and the
    // tiller's surrounds.
    block(1012, 207, -2, 452, 462, 3, 8, PANEL, 1);
    // The document stowage's lid and the oxygen mask's box.
    block(1090, 1150, 1, 250, 330, 5, 10, FRAME, 1.5);
    block(1090, 900, 1, 200, 120, 7, 8, DARK, 1.5);
    block(1090, 900, 8, 60, 18, 3, 4, 0xb52a21, 1);
    // The armrest behind the stick, on its post.
    block(850, 760, 1, 70, 90, 120, 14, DARK, 3);
    block(850, 700, 121, 92, 290, 34, 24, LEATHER, 9);
  });
  k.solids(deck(sign, STICK[0], CONSOLE_Y + 0.001, STICK[2]), (h) => stickParts(h, () => {}).sidestick());
  k.solids(deck(sign, 1.03, CONSOLE_Y + 0.004, 0.17), (h) => stickParts(h, () => {}).tiller());
}

function seat(h: Hardware) {
  const { block, at } = h;
  block(0, 40, 0, 380, 420, 45, 20, DARK, 6);
  block(0, 40, 45, 170, 220, 250, 20, TRIM, 6);
  block(0, 10, 290, 470, 470, 45, 40, DARK, 10);
  block(0, 0, 330, 460, 460, 95, 60, SEAT, 26);
  for (const s of [-1, 1]) block(s * 190, 0, 372, 90, 440, 70, 36, LEATHER, 20);
  // The back, leaning aft, and the headrest.
  at(0, 235, 372, "X", 0.2, () => {
    block(0, 60, 0, 470, 60, 640, 28, SHELL, 18);
    block(0, 10, 10, 440, 95, 610, 44, SEAT, 26);
    for (const s of [-1, 1]) block(s * 180, -14, 30, 84, 110, 520, 38, LEATHER, 22);
    block(0, 30, 640, 260, 74, 170, 34, LEATHER, 22);
    for (const s of [-1, 1]) block(s * 70, -40, 70, 44, 8, 590, 4, 0x20262c, 1);
  });
  block(0, 90, 428, 60, 60, 26, 10, STEEL, 4);
  block(-262, 110, 560, 62, 330, 34, 22, LEATHER, 9);
}

function pedals(h: Hardware) {
  for (const s of [-1, 1]) {
    h.at(s * 105, 0, 190, "X", 0.5, () => {
      h.block(0, 0, 0, 104, 14, 210, 10, STEEL, 3);
      for (let i = 0; i < 7; i++) h.block(0, 9, 22 + i * 27, 88, 6, 9, 3, DARK, 1);
    });
    h.block(s * 105, -70, 0, 34, 60, 260, 8, DARK, 3);
  }
  h.block(0, -60, 0, 46, 90, 330, 12, TRIM, 4);
}

// The openings of the pedestal and the main panel the built levers move in.
const flapSlot = cutouts("aft").fittings[1];
export const FLAP_TRAVEL_MM = 64;
const GEAR_LEVER = { x: 218, y: 779 };
export const GEAR_TRAVEL_MM = 38;

export function a320Shell(k: Kit) {
  quadrantMarks(k);
  for (const sign of [1, -1]) {
    sideConsole(k, sign);
    k.solids(deck(sign, SEAT_X, 0, 0.92), seat);
    k.solids(deck(sign, SEAT_X, 0, -0.16), pedals);
  }
  // The landing gear panel fills the main panel's stepped opening.
  const main = panelFrame("main");
  k.solids(main, (h) => {
    h.block(GEAR_FACE.x, -GEAR_FACE.y, -5, GEAR_FACE.w + 2, GEAR_FACE.h + 6, 5.4, 2, PANEL, 0.6);
    h.block(GEAR_LEVER.x + 2, -747, -5, 46, 143, 5.4, 3, PANEL, 0.6);
    h.block(GEAR_LEVER.x, -(GEAR_LEVER.y + 2), 0.2, 13, GEAR_TRAVEL_MM + 24, 0.6, 5, 0x0b0d0f, 0);
    h.disc(GEAR_LEVER.x, -694, 0.2, 5, 1.6, STEEL);
    h.at(GEAR_LEVER.x, -694, 2, "X", 0.4, () => h.spindle(0, 0, 0, [[0, 1.6], [8, 1.6], [14, 2.8], [18, 1.8]], STEEL));
  });
  k.on(main);
  k.text("UP", GEAR_LEVER.x - 11, GEAR_LEVER.y + 22, 0.5, 3.6);
  k.text("DOWN", GEAR_LEVER.x - 14, GEAR_LEVER.y - 22, 0.5, 3.6);
  k.text("A/SKID & N/W STRG", GEAR_LEVER.x + 1, 710, 0.5, 2.8, undefined, "center", 38);
  k.text("ON", GEAR_LEVER.x + 11, 699, 0.5, 2.6);
  k.text("OFF", GEAR_LEVER.x + 11, 689, 0.5, 2.6);
}

// The thrust levers' detents, written on the quadrant beside them.
const DETENTS: readonly [string, number][] = [["TO GA", 1], ["FLX MCT", 35 / 45], ["CL", 25 / 45], ["0", 0], ["FULL REV", -1]];
function quadrantMarks(k: Kit) {
  const { pivot, radius, at } = a320Levers;
  for (const [text, thrust] of DETENTS) {
    const a = at({ thrust, flaps: 0, speedbrake: 0, gearDown: true }).thrust;
    const sin = Math.sin(a), cos = Math.cos(a);
    // Across the deck, forward along the arc, out of it.
    k.on(new Matrix4().set(0.001, 0, 0, 0, 0, 0.001 * sin, 0.001 * cos, pivot.y + radius * cos, 0, -0.001 * cos, 0.001 * sin, pivot.z + radius * sin, 0, 0, 0, 1));
    for (const x of [-62, 62]) k.text(text, x, 0, 0.6, 3.4, undefined, "center", 13);
  }
}

// The moving parts, each in its own frame.
export function gearLever(h: Hardware) {
  h.block(0, 0, 0, 6, 9, 30, 2, STEEL, 1);
  // Its knob is a wheel.
  h.at(-9, 0, 34, "Y", Math.PI / 2, () => {
    h.disc(0, 0, 0, 14, 18, DARK, 4);
    h.disc(0, 0, -0.6, 6, 19.2, STEEL, 1);
  });
}
export const gearLeverAt = panelFrame("main").multiply(new Matrix4().makeTranslation(GEAR_LEVER.x, GEAR_LEVER.y + GEAR_TRAVEL_MM / 2, 0));

export function flapLever(h: Hardware) {
  h.block(0, 0, -20, 7, 12, 62, 2, STEEL, 1);
  h.block(0, 0, 40, 46, 15, 19, 6, SHELL, 3);
  h.block(0, 0, 36, 20, 13, 6, 3, BLACK, 1);
}
export const flapLeverAt = panelFrame("aft").multiply(new Matrix4().makeTranslation(flapSlot.x, flapSlot.y + FLAP_TRAVEL_MM / 2, 0));

// The sidestick's grip about its joint, and where that is.
export const grip = (h: Hardware) => stickParts(h, () => {}).gripGeometry();
export const gripAt = (sign: number) => deck(sign, STICK[0], CONSOLE_Y + 0.068, STICK[2]);
