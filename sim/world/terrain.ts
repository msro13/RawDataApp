// The ground's height from a baked grid (scripts/terrain/bake.py): heights in
// decimetres above mean sea level on regular grids, the finest that covers a
// point first, bilinear between its corners. Pure: no files, no platform.
//
// A grid's frame is the airport's: x metres east and y north of its
// reference (Gatwick: runway 26L's threshold), rows from the south.

export type TerrainGrid = {
  readonly name: string;
  readonly x0: number;
  readonly y0: number;
  readonly step: number;
  readonly nx: number;
  readonly ny: number;
  readonly dm: string; // Int16 little-endian, base64
};

export type Terrain = (eastM: number, northM: number) => number;

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function base64Bytes(text: string): Uint8Array {
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64.length; i++) lookup[B64.charCodeAt(i)] = i;
  const clean = text.replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let acc = 0;
  let k = 0;
  for (let i = 0; i < clean.length; i++) {
    acc = (acc << 6) | lookup[clean.charCodeAt(i)];
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[k++] = (acc >> bits) & 255;
    }
  }
  return out.subarray(0, k);
}

type Decoded = { x0: number; y0: number; step: number; nx: number; ny: number; h: Float32Array };

function decode(g: TerrainGrid): Decoded {
  const bytes = base64Bytes(g.dm);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const h = new Float32Array(g.nx * g.ny);
  for (let i = 0; i < h.length; i++) h[i] = view.getInt16(i * 2, true) / 10;
  return { x0: g.x0, y0: g.y0, step: g.step, nx: g.nx, ny: g.ny, h };
}

function sample(d: Decoded, x: number, y: number): number | null {
  const u = (x - d.x0) / d.step;
  const v = (y - d.y0) / d.step;
  if (!(u >= 0 && v >= 0 && u <= d.nx - 1 && v <= d.ny - 1)) return null;
  const i = Math.min(Math.floor(u), d.nx - 2);
  const j = Math.min(Math.floor(v), d.ny - 2);
  const fu = u - i;
  const fv = v - j;
  const a = d.h[j * d.nx + i];
  const b = d.h[j * d.nx + i + 1];
  const c = d.h[(j + 1) * d.nx + i];
  const e = d.h[(j + 1) * d.nx + i + 1];
  return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + e * fu) * fv;
}

// The terrain of `grids`, finest first, decoded on the first call; outside
// them all, `beyond` (m).
export function gridTerrain(grids: readonly TerrainGrid[], beyond: number): Terrain {
  let decoded: Decoded[] | null = null;
  return (x, y) => {
    decoded ??= grids.map(decode);
    for (const d of decoded) {
      const h = sample(d, x, y);
      if (h !== null) return h;
    }
    return beyond;
  };
}
