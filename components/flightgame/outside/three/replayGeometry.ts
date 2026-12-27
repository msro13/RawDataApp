import { BufferAttribute, BufferGeometry } from "three";

export type PackedMesh = { pos: string; nor: string; uv: string; index: string; col?: string };

function bytes(base64: string): ArrayBuffer {
  const text = atob(base64);
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out.buffer;
}

// As floats: the GPU wants its corners in fours of bytes, which the packed
// ones are not.
export function unpack(part: PackedMesh, unitsPerMetre = 1000): BufferGeometry {
  const floats = (a: ArrayLike<number>, over: number) => Float32Array.from(a, (v) => v / over);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(floats(new Int16Array(bytes(part.pos)), unitsPerMetre), 3));
  g.setAttribute("normal", new BufferAttribute(floats(new Int8Array(bytes(part.nor)), 127), 3));
  g.setAttribute("uv", new BufferAttribute(floats(new Uint16Array(bytes(part.uv)), 65535), 2));
  if (part.col) g.setAttribute("color", new BufferAttribute(floats(new Uint8Array(bytes(part.col)), 255), 3));
  g.setIndex(new BufferAttribute(new Uint16Array(bytes(part.index)), 1));
  return g;
}

// The body seen from above, its triangles (x right, z aft, from the centre
// of gravity): what its shadow is painted from.
export function planTriangles(g: BufferGeometry): [x: number, z: number][][] {
  const p = g.getAttribute("position");
  const index = g.getIndex()!;
  const out: [number, number][][] = [];
  for (let i = 0; i < index.count; i += 3) out.push([0, 1, 2].map((c): [number, number] => [p.getX(index.getX(i + c)), p.getZ(index.getX(i + c))]));
  return out;
}
