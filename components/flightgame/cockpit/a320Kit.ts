// The A320 deck's parts bin: solid pieces on any of the model's panels,
// merged into one mesh, and white legends from one sheet, merged into
// another, so that some nine hundred fittings cost two draw calls.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Matrix3, Matrix4, SRGBColorSpace, Vector3 } from "three";

import data from "./a320.data.json";
import { panelShade } from "./a320Cabin";
import { finishOf, sorted } from "./a320Materials";
import { hardware, type Hardware } from "./sideGeometry";

export type PanelName = keyof typeof data.panels;
// [x, y, width, height, round], millimetres on the panel.
export type Cutout = { x: number; y: number; w: number; h: number; round: boolean };

// A panel's millimetres to the cockpit's metres: x right, y up and z out
// of the panel, toward the crew.
export function panelFrame(name: PanelName, lift = 0): Matrix4 {
  const { u, v, n, d } = data.panels[name];
  const at = new Vector3(...(n as [number, number, number])).multiplyScalar(d + lift);
  return new Matrix4()
    .makeScale(0.001, 0.001, 0.001)
    .multiply(new Matrix4().set(u[0], v[0], n[0], at.x, u[1], v[1], n[1], at.y, u[2], v[2], n[2], at.z, 0, 0, 0, 1));
}

// Some baked faces stand up to 0.29 mm above the nominal plane. Shadows
// draw first, then the ink at the same height, neither writing depth.
export const PRINT_MM = 0.35;

const SCREW_MM = 5; // the plates' own screws are no wider
export function cutouts(name: PanelName) {
  const all = data.panels[name].holes.map(([x, y, w, h, round]) => ({ x, y, w, h, round: round === 1 }));
  const screw = (c: Cutout) => c.w <= SCREW_MM && c.h <= SCREW_MM;
  return { fittings: all.filter((c) => !screw(c)), screws: all.filter(screw) };
}

type Rect = { u: number; v: number; w: number; h: number; aspect: number };
export type Align = "center" | "left" | "right";

export const SHEET = 2048;
const FACE = '"Helvetica Neue", Arial, sans-serif';

const FOOT = 0.68; // the thing's own share of its shadow's square

// A soft square and a soft disc of black, side by side.
export function softShadows() {
  const n = 64, page = document.createElement("canvas");
  page.width = n * 2;
  page.height = n;
  const c = page.getContext("2d")!;
  const image = c.createImageData(n * 2, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n * 2; x++) {
    const u = Math.abs(((x % n) + 0.5) / n - 0.5) * 2, v = Math.abs((y + 0.5) / n - 0.5) * 2;
    const q = 0.3; // the square's corners' radius
    const far = x < n ? Math.hypot(Math.max(0, u - FOOT + q), Math.max(0, v - FOOT + q)) + FOOT - q : Math.hypot(u, v);
    const t = Math.max(0, Math.min(1, (1 - far) / (1 - FOOT * 0.86)));
    image.data[(y * n * 2 + x) * 4 + 3] = 255 * 0.43 * t * t * (3 - 2 * t);
  }
  c.putImageData(image, 0, 0);
  return new CanvasTexture(page);
}

export function kit() {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], finish: number[] = [];
  const ink = new Color();
  const sheet = () => ({ pos: [] as number[], uv: [] as number[], idx: [] as number[] });
  const flat = sheet(), dusk = sheet();
  const page = document.createElement("canvas");
  page.width = page.height = SHEET;
  const pen = page.getContext("2d")!;
  const known = new Map<string, Rect>();
  const inks: string[] = [];
  let shelfX = 4, shelfY = 4, shelfH = 0;
  let frame = new Matrix4();

  // Solids: `build` draws with the side consoles' tools (sideGeometry.ts),
  // whose second axis runs down the panel. On a panel they take its shade.
  function solids(at: Matrix4, build: (h: Hardware) => void, on?: PanelName) {
    const h = hardware(on !== undefined);
    build(h);
    const g = h.geometry();
    const start = pos.length / 3;
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), c = g.getAttribute("color");
    const turn = new Matrix3().getNormalMatrix(at);
    const a = new Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(at);
      pos.push(a.x, a.y, a.z);
      a.fromBufferAttribute(n, i).applyMatrix3(turn).normalize();
      nor.push(a.x, a.y, a.z);
      ink.fromBufferAttribute(c, i);
      finish.push(finishOf(ink.getHex()));
      const open = on ? panelShade(on, p.getX(i), p.getY(i)) : 1;
      col.push(ink.r * open, ink.g * open, ink.b * open);
    }
    // A mirrored frame turns the faces round.
    const index = g.getIndex()!, order = at.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
    for (let i = 0; i < index.count; i += 3) for (const j of order) idx.push(start + index.getX(i + j));
    g.dispose();
  }

  // A legend's place on the sheet, drawn once however often it is used.
  function print(text: string, px: number, ink: string): Rect {
    const key = `${px}${ink}${text}`;
    const old = known.get(key);
    if (old) return old;
    pen.font = `600 ${px}px ${FACE}`;
    const w = Math.ceil(pen.measureText(text).width) + 6, h = Math.ceil(px * 1.24);
    if (shelfX + w > SHEET - 20) {
      shelfX = 4;
      shelfY += shelfH + 2;
      shelfH = 0;
    }
    if (shelfY + h > SHEET) throw new Error("The A320 legends' sheet is full");
    pen.fillStyle = ink;
    pen.textBaseline = "middle";
    pen.textAlign = "center";
    pen.fillText(text, shelfX + w / 2, shelfY + h / 2 + px * 0.04);
    const r = { u: shelfX / SHEET, v: shelfY / SHEET, w: w / SHEET, h: h / SHEET, aspect: w / h };
    known.set(key, r);
    shelfX += w + 2;
    shelfH = Math.max(shelfH, h);
    return r;
  }

  // One line, `size` mm tall, squeezed to `max` mm across.
  function text(line: string, x: number, y: number, z: number, size: number, ink = "#eef4f8", align: Align = "center", max = Infinity) {
    if (!line) return;
    const r = print(line, size > 4 ? 44 : 30, ink);
    const h = size * 1.24, w = Math.min(max, h * r.aspect);
    const left = align === "center" ? x - w / 2 : align === "left" ? x : x - w;
    const a = flat.pos.length / 3;
    const p = new Vector3();
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      p.set(left + i * w, y + (j - 0.5) * h, z).applyMatrix4(frame);
      flat.pos.push(p.x, p.y, p.z);
      flat.uv.push(r.u + i * r.w, 1 - r.v - (1 - j) * r.h);
    }
    flat.idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }

  // The soft shadow of a thing `w` by `h` on the panel under it, a little
  // down from it: the light comes from the windows over the panels.
  function shadow(x: number, y: number, w: number, h: number, round: boolean, high = 1) {
    const [a, b] = [((w / FOOT) * high) / 2, ((h / FOOT) * high) / 2];
    const start = dusk.pos.length / 3;
    const p = new Vector3();
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      p.set(x + i * a, y - high + j * b, PRINT_MM).applyMatrix4(frame);
      dusk.pos.push(p.x, p.y, p.z);
      dusk.uv.push((round ? 0.75 : 0.25) + i * 0.25, 0.5 + j * 0.5);
    }
    dusk.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  // A line of one ink, `wide` mm across; its corners closed by half that.
  function rule(x0: number, y0: number, x1: number, y1: number, wide: number, ink: string, z = PRINT_MM) {
    const r = swatch(ink);
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const dx = ((x1 - x0) / len) * (wide / 2), dy = ((y1 - y0) / len) * (wide / 2);
    quad([[x0 - dx + dy, y0 - dy - dx], [x1 + dx + dy, y1 + dy - dx], [x1 + dx - dy, y1 + dy + dx], [x0 - dx - dy, y0 - dy + dx]], z, r);
  }
  function quad(corners: [number, number][], z: number, [u, v]: [number, number]) {
    const a = flat.pos.length / 3;
    const p = new Vector3();
    for (const [x, y] of corners) {
      p.set(x, y, z).applyMatrix4(frame);
      flat.pos.push(p.x, p.y, p.z);
      flat.uv.push(u, 1 - v);
    }
    flat.idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  // A patch of plain ink on the sheet, down its last column.
  function swatch(ink: string): [number, number] {
    let i = inks.indexOf(ink);
    if (i < 0) {
      i = inks.push(ink) - 1;
      pen.fillStyle = ink;
      pen.fillRect(SHEET - 16, i * 16, 16, 16);
    }
    return [(SHEET - 8) / SHEET, (i * 16 + 8) / SHEET];
  }

  return {
    solids,
    shadow,
    text,
    rule,
    // Letters one under the other, `step` mm apart, about their middle.
    column(word: string, x: number, y: number, z: number, size: number, step = size * 1.25) {
      [...word].forEach((t, i) => text(t, x, y + ((word.length - 1) / 2 - i) * step, z, size));
    },
    // Through several points, one after the other.
    path(ink: string, wide: number, ...points: [number, number][]) {
      for (let i = 1; i < points.length; i++) rule(...points[i - 1], ...points[i], wide, ink);
    },
    box(x: number, y: number, w: number, h: number, wide: number, ink: string, z = PRINT_MM) {
      const [a, b, c, d] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
      rule(a, c, b, c, wide, ink, z);
      rule(a, d, b, d, wide, ink, z);
      rule(a, c, a, d, wide, ink, z);
      rule(b, c, b, d, wide, ink, z);
    },
    // Pointing up, down, left or right.
    arrow(x: number, y: number, size: number, dx: number, dy: number, ink: string, z = 0.36) {
      const tip: [number, number] = [x + dx * size, y + dy * size];
      quad([tip, [x - dy * size * 0.7, y + dx * size * 0.7], [x + dy * size * 0.7, y - dx * size * 0.7], tip], z, swatch(ink));
    },
    patch(x: number, y: number, w: number, h: number, ink: string, z = 0.34) {
      quad([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], z, swatch(ink));
    },
    // The frame the legends that follow are written in.
    on(at: Matrix4) {
      frame = at;
    },
    finish() {
      const solid = new BufferGeometry();
      solid.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
      solid.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
      solid.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
      sorted(solid, idx, (v) => finish[v]);
      const [legends, shadows] = [flat, dusk].map((s) => {
        const g = new BufferGeometry();
        g.setAttribute("position", new BufferAttribute(new Float32Array(s.pos), 3));
        g.setAttribute("uv", new BufferAttribute(new Float32Array(s.uv), 2));
        g.setIndex(new BufferAttribute(new Uint32Array(s.idx), 1));
        return g;
      });
      const map = new CanvasTexture(page);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      return { solid, legends, shadows, map };
    },
  };
}
export type Kit = ReturnType<typeof kit>;
