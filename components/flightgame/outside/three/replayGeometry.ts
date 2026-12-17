import { BufferAttribute, BufferGeometry } from "three";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "@/sim/game/replay";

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

// The fans' turns a second: slower than the LEAP's (some 12 at idle), which
// a screen's 60 frames a second would show turning backwards; still twice
// as fast at full reverse as at idle.
const FAN = { idle: A320CEO_CFM56.n1Idle, base: 0.35, perN1: 1.2 };
const fanRate = (n1: number) => FAN.base + FAN.perN1 * (Number.isFinite(n1) ? n1 : FAN.idle);

// The fans' turns since the track's start, at its moment t: what the rate
// adds up to, so that it plays again the same from anywhere.
export function fanSpin({ frames }: { frames: readonly ReplayFrame[] }): (t: number) => number {
  const turns = [0];
  for (let i = 1; i < frames.length; i++) turns.push(turns[i - 1] + ((frames[i].t - frames[i - 1].t) * (fanRate(frames[i].n1) + fanRate(frames[i - 1].n1))) / 2);
  return (t) => {
    if (!frames.length) return 0;
    if (t <= frames[0].t) return (t - frames[0].t) * fanRate(frames[0].n1);
    let i = 0;
    while (i + 1 < frames.length && frames[i + 1].t < t) i++;
    return turns[i] + (t - frames[i].t) * fanRate(frames[i].n1);
  };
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
