// The A320 deck's parts bin: solid pieces on any of the model's panels,
// merged into one mesh, and white legends from one sheet, merged into
// another, so that some nine hundred fittings cost two draw calls.
import { BufferAttribute, BufferGeometry, CanvasTexture, Matrix3, Matrix4, SRGBColorSpace, Vector3 } from "three";

import data from "./a320.data.json";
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

export function kit() {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const flat = { pos: [] as number[], uv: [] as number[], idx: [] as number[] };
  const page = document.createElement("canvas");
  page.width = page.height = SHEET;
  const pen = page.getContext("2d")!;
  const known = new Map<string, Rect>();
  let shelfX = 4, shelfY = 4, shelfH = 0;
  let frame = new Matrix4();

  // Solids: `build` draws with the side consoles' tools (sideGeometry.ts),
  // whose second axis runs down the panel.
  function solids(at: Matrix4, build: (h: Hardware) => void) {
    const h = hardware();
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
      col.push(c.getX(i), c.getY(i), c.getZ(i));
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
    if (shelfX + w > SHEET - 4) {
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

  return {
    solids,
    text,
    // The frame the legends that follow are written in.
    on(at: Matrix4) {
      frame = at;
    },
    finish() {
      const solid = new BufferGeometry();
      solid.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
      solid.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
      solid.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
      solid.setIndex(new BufferAttribute(new Uint32Array(idx), 1));
      const legends = new BufferGeometry();
      legends.setAttribute("position", new BufferAttribute(new Float32Array(flat.pos), 3));
      legends.setAttribute("uv", new BufferAttribute(new Float32Array(flat.uv), 2));
      legends.setIndex(new BufferAttribute(new Uint32Array(flat.idx), 1));
      const map = new CanvasTexture(page);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      return { solid, legends, map };
    },
  };
}
export type Kit = ReturnType<typeof kit>;
