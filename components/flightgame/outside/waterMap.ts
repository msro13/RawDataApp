// One linear, mipmapped texture for both windshields. RG are the slopes of
// a periodic wave field. BA are sampled separately, in runway coordinates:
// distance to the waterline and the height of the canopy it can reflect.
// One texel spans 8 m, from r = 0, a = -1024.
import type { Countryside, P } from "./countrysideGeometry";
import { rng } from "./three/textures";

export const WATER_W = 256, WATER_H = 512;

export function waterMap(land: Countryside) {
  const size = WATER_W * WATER_H;
  const data = new Uint8Array(4 * size);
  const rand = rng(731);
  // Superimpose waves travelling mostly downwind, with integer numbers of
  // cycles across the tile. The two derivatives of each wave share a phase.
  const cos = Float32Array.from({ length: 512 }, (_, i) => Math.cos(i * Math.PI / 256));
  const dx = new Float32Array(size), dy = new Float32Array(size);
  for (let k = 0; k < 48; k++) {
    const phase = Math.floor(rand() * 512);
    const angle = (rand() - 0.5) * 2.4;
    const frequency = 6 * 2 ** (rand() * 3);
    const u = 2 * Math.round(frequency * Math.cos(angle)), v = Math.round(2 * frequency * Math.sin(angle));
    for (let y = 0, i = 0; y < WATER_H; y++) {
      for (let x = 0; x < WATER_W; x++, i++) {
        const s = cos[(phase + u * x + v * y) & 511] * 5 / frequency;
        dx[i] += s * u;
        dy[i] += s * v;
      }
    }
  }
  const byte = (n: number) => Math.min(255, Math.max(0, Math.round(n)));
  for (let i = 0; i < size; i++) {
    data[i * 4] = byte(127.5 + dx[i]);
    data[i * 4 + 1] = byte(127.5 + dy[i]);
    data[i * 4 + 2] = 255;
  }

  function stamp(a: number, r: number, radius: number, height = 0) {
    const cx = r / 8 - 0.5, cy = (a + 1024) / 8 - 0.5, reach = radius / 8;
    for (let y = Math.max(0, Math.ceil(cy - reach)); y <= Math.min(WATER_H - 1, cy + reach); y++) {
      for (let x = Math.max(0, Math.ceil(cx - reach)); x <= Math.min(WATER_W - 1, cx + reach); x++) {
        const d = 8 * Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
        const i = (y * WATER_W + x) * 4;
        if (height) data[i + 3] = Math.max(data[i + 3], byte(255 * height / 24 * (1 - (d / radius) ** 2)));
        else data[i + 2] = Math.min(data[i + 2], byte(d * 255 / radius));
      }
    }
  }

  function bank(points: P[]) {
    points.forEach(([a, r], i) => {
      const [b, s] = points[(i + 1) % points.length];
      const n = Math.ceil(Math.hypot(b - a, s - r) / 4);
      for (let j = 0; j < n; j++) stamp(a + (b - a) * j / n, r + (s - r) * j / n, 192);
    });
  }
  for (const f of land.flats) if (f.shore) bank(f.shore);
  for (const tree of land.trees) stamp(tree.a, tree.r, tree.radius + 9, tree.height);
  return data;
}
