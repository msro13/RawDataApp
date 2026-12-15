// The replay aircraft's baked parts (a321.data.ts) as three.js geometry:
// shared by the aircraft (a321.ts) and its gear (a321Gear.ts).
import { BufferAttribute, BufferGeometry, Mesh, type Material } from "three";

import type { Finish, PackedPart } from "./a321.data";
import { standing } from "./shapes";

export type Finishes = Record<Finish, Material>;

function bytes(base64: string): ArrayBuffer {
  const text = atob(base64);
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out.buffer;
}

// As floats: the GPU wants its corners in fours of bytes, which the packed
// ones are not. Each run of one finish a group, its material's index the
// run's.
export function unpack(part: PackedPart): BufferGeometry {
  const floats = (a: ArrayLike<number>, over: number) => Float32Array.from(a, (v) => v / over);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(floats(new Int16Array(bytes(part.pos)), 1000), 3));
  g.setAttribute("normal", new BufferAttribute(floats(new Int8Array(bytes(part.nor)), 127), 3));
  g.setAttribute("uv", new BufferAttribute(floats(new Uint16Array(bytes(part.uv)), 65535), 2));
  g.setAttribute("color", new BufferAttribute(floats(new Uint8Array(bytes(part.col)), 255), 3));
  g.setIndex(new BufferAttribute(new Uint16Array(bytes(part.index)), 1));
  let start = 0;
  part.groups.forEach(({ count }, i) => {
    g.addGroup(start, count, i);
    start += count;
  });
  return g;
}

// A part drawn in its finishes, standing among the airport's things.
export function finished(part: PackedPart, finishes: Finishes, geometry: BufferGeometry = unpack(part)): Mesh {
  return standing(new Mesh(geometry, part.groups.map(({ finish }) => finishes[finish])));
}
