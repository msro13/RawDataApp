// The cabin round the A320's panels: windows, lining, ceiling, seats and
// pedals, the A350 deck's own drawn in to the narrower cockpit
// (scripts/aircraft/bake-a320-cabin.py), and the soft shade that script
// worked out for them, for the user's model and over each of its panels.
import { BufferAttribute, BufferGeometry } from "three";

import data from "./a320Cabin.data.json";
import type { PanelName } from "./a320Kit";
import own from "./a320.data.json";
import { inflate } from "./unpack";

export const CABIN = data.parts;

// How far a corner's shade darkens it: never to black, the cabin's own
// light goes round corners.
const DEEPEST = 0.22;
export const lit = (open: number) => DEEPEST + (1 - DEEPEST) * Math.min(1, open * 1.12);

export function cabinPart(p: (typeof data.parts)[number]) {
  const bytes = inflate(p.data);
  const g = new BufferGeometry();
  let at = bytes.byteOffset;
  g.setIndex(new BufferAttribute(new Uint32Array(bytes.buffer, at, p.indices), 1));
  at += p.indices * 4;
  const pos = new Int16Array(bytes.buffer, at, p.count * 3);
  g.setAttribute("position", new BufferAttribute(Float32Array.from(pos, (n) => n / 10000), 3));
  at += pos.byteLength;
  const nor = new Int8Array(bytes.buffer, at, p.count * 3);
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(nor, (n) => n / 127), 3));
  at += nor.byteLength;
  const col = new Float32Array(p.count * 3);
  new Uint8Array(bytes.buffer, at, p.count).forEach((open, i) => col.fill(lit(open / 255), i * 3, i * 3 + 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  return g;
}

// The shade of the model's own vertices, part by part, and which of the
// triangles of its fixed part, the first, any of the views can see: a bit
// each, the others left undrawn.
export const modelShade = (part: number) => inflate(data.shades[part]);
export function modelSeen() {
  const bits = inflate(data.seen);
  return (triangle: number) => ((bits[triangle >> 3] >> (7 - (triangle & 7))) & 1) === 1;
}

// The shade at a point of a panel, in its millimetres.
export function panelShade(name: PanelName, x: number, y: number): number {
  const { w, h, open } = data.maps[name];
  const [x0, y0, x1, y1] = own.panels[name].box;
  const u = Math.max(0, Math.min(w - 1.001, ((x - x0) / (x1 - x0)) * (w - 1)));
  const v = Math.max(0, Math.min(h - 1.001, ((y - y0) / (y1 - y0)) * (h - 1)));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const at = (m: number, n: number) => open[(j + n) * w + i + m];
  return lit((at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b);
}
