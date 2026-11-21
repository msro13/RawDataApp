// The airport's ground in the windshield (the plan's "Flight game world on
// Metal" row, step 4; Malé's since 21 Nov 2026): the tiles
// scripts/terrain/bake.py baked from the open data (assets/terrain/vrmm),
// drawn as a quadtree round the eye.
//
// The quadtree's nodes are squares from the threshold, 40.96 km (level 2,
// the roots, over 81.92 km square) halving to 2.56 km (level −2) near the
// eye: a node splits while the eye is within its size of it. Each is a
// grid of 65 × 65 corners, so the ground is 40 m between them nearest the
// eye and 640 m at the roots. A node draws its own baked tile where there
// is one (levels 0 to 2) and the eye is near enough for its detail to
// show, otherwise the part of its parent's under it; the tiles load as they
// are wanted, the nearest first, and the least lately used go. Round the
// quadtree the far tile, to 82 km (where a fair day's haze leaves almost
// nothing), with a hole where the quadtree is. Each node hangs a skirt
// from its edges, so a coarser neighbour shows no crack beside it.
//
// The colour: the satellite's, lit by the slopes facing the sun (the image
// is already lit as the ground was: only the relief of the heights is
// added), and near the eye a fine grain picked by what covers the ground
// (level 0's cover: woods, fields, buildings, water), so it stays sharp
// down to the flare. The heights over the runway's (y up from the
// threshold, as the windshield's frame), flat under the runway.
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
} from "three/webgpu";
import { clamp, dot, float, length, mix, normalWorld, positionView, positionWorld, smoothstep, texture, uv, vec3, vec4 } from "three/tsl";

import { rng } from "./textures";

export type TerrainManifest = {
  threshold: { elevationM: number };
  tiles: number[][]; // [level, i, j]
  far: { x0: number; y0: number; sizeM: number; heightN: number };
};

// The baked tiles' manifest, and a URL for each of their files (by name).
export type TerrainSource = { manifest: TerrainManifest; url: (file: string) => string | undefined };

const BASE_M = 10_240; // level 0's tiles
const ROOT_LEVEL = 2;
const MIN_LEVEL = -2;
const SPLIT = 1; // a node splits while the eye is within its size of it
// A node draws its own tile within these of the eye (levels 0 and 1;
// beyond, its parent's): 10 m a pixel to 8 km, 20 m to 16 km.
const TEXTURE_WITHIN_M = [8_000, 16_000];
const N = 65; // corners a side
const MAX_DATA = 24; // baked tiles kept loaded (each about 5.6 MB on the GPU)
const LOADS_AT_ONCE = 2;
const SUN = new Vector3(Math.sin((160 * Math.PI) / 180) * Math.cos((38 * Math.PI) / 180), Math.sin((38 * Math.PI) / 180), -Math.cos((160 * Math.PI) / 180) * Math.cos((38 * Math.PI) / 180)).normalize();

const sizeOf = (level: number) => BASE_M * 2 ** level;
const keyOf = (level: number, i: number, j: number) => `${level}_${i}_${j}`;

type Data = {
  name: string;
  x0: number;
  y0: number;
  size: number;
  tex: Texture;
  heights: Float32Array; // n × n corners, rows from the north
  n: number;
  cover: Texture | null;
  material: MeshBasicNodeMaterial | null;
  used: number;
};

type Node = { level: number; i: number; j: number; x0: number; y0: number; size: number };

// ---- Loading ----

function loadTexture(url: string, srgb: boolean): Promise<Texture> {
  return new TextureLoader().loadAsync(url).then((t) => {
    if (srgb) t.colorSpace = SRGBColorSpace;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 4;
    return t;
  });
}

// A height tile: (red × 256 + green) / 10 − 100 m above the sea.
async function loadHeights(url: string): Promise<{ h: Float32Array; n: number }> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  const n = img.naturalWidth;
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2D canvas");
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, n, img.naturalHeight).data;
  const h = new Float32Array(n * img.naturalHeight);
  for (let k = 0; k < h.length; k++) h[k] = (px[k * 4] * 256 + px[k * 4 + 1]) / 10 - 100;
  return { h, n };
}

// ---- The grain near the eye ----

// Four tiling grains, one a channel, about 0.5 on average: woods (crowns),
// fields (rows and tufts), buildings (roofs of one shade each, streets
// between them), water (ripples).
function grainTexture(): DataTexture {
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  const noise = (cells: number, seed: number) => {
    const g = rng(seed);
    const grid = Array.from({ length: cells * cells }, () => g());
    return (x: number, y: number) => {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const i = Math.floor(fx);
      const j = Math.floor(fy);
      const u = fx - i;
      const v = fy - j;
      const at = (a: number, b: number) => grid[((b + cells) % cells) * cells + ((a + cells) % cells)];
      const s = (t: number) => t * t * (3 - 2 * t);
      return (at(i, j) * (1 - s(u)) + at(i + 1, j) * s(u)) * (1 - s(v)) + (at(i, j + 1) * (1 - s(u)) + at(i + 1, j + 1) * s(u)) * s(v);
    };
  };
  // Roofs: the nearest of points jittered in a grid that wraps, each its
  // own shade; the streets where two are about as near.
  const CELLS = 24;
  const g = rng(41);
  const pts = Array.from({ length: CELLS * CELLS }, (_, k) => ({
    x: ((k % CELLS) + 0.15 + 0.7 * g()) * (size / CELLS),
    y: (Math.floor(k / CELLS) + 0.15 + 0.7 * g()) * (size / CELLS),
    shade: g(),
  }));
  const roofs = (x: number, y: number) => {
    const ci = Math.floor((x / size) * CELLS);
    const cj = Math.floor((y / size) * CELLS);
    let d1 = Infinity;
    let d2 = Infinity;
    let shade = 0;
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const i = (ci + a + CELLS) % CELLS;
        const j = (cj + b + CELLS) % CELLS;
        const p = pts[j * CELLS + i];
        // The point's copy nearest this pixel, across the wrap.
        let dx = Math.abs(p.x - x);
        let dy = Math.abs(p.y - y);
        dx = Math.min(dx, size - dx);
        dy = Math.min(dy, size - dy);
        const d = Math.max(dx, dy * 1.3); // squarish blocks
        if (d < d1) {
          d2 = d1;
          d1 = d;
          shade = p.shade;
        } else if (d < d2) d2 = d;
      }
    }
    return d2 - d1 < 1.6 ? 0.18 : 0.3 + 0.45 * shade;
  };
  const crowns = noise(64, 3);
  const crowns2 = noise(160, 4);
  const tufts = noise(96, 5);
  const patches = noise(12, 8);
  const ripples = noise(40, 7);
  const r = rng(26);
  const clamp01 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4;
      const woods = 0.2 + 0.55 * crowns(x, y) ** 1.6 + 0.3 * crowns2(x, y);
      const rows = 0.5 + 0.08 * Math.sin((y / size) * Math.PI * 2 * 64 + 3 * patches(x, y));
      const fields = rows * 0.6 + 0.25 * tufts(x, y) + 0.15 * patches(x, y) + 0.04 * (r() - 0.5);
      const water = 0.45 + 0.1 * ripples(x, y);
      data[k] = clamp01(woods);
      data[k + 1] = clamp01(fields);
      data[k + 2] = clamp01(roofs(x, y));
      data[k + 3] = clamp01(water);
    }
  }
  const t = new DataTexture(data, size, size);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// ---- Geometry ----

// The heights of `d` at a point x east, y north of the threshold.
function heightAt(d: Data, x: number, y: number): number {
  const step = d.size / (d.n - 1);
  const c = Math.min(Math.max((x - d.x0) / step, 0), d.n - 1);
  const r = Math.min(Math.max((d.y0 + d.size - y) / step, 0), d.n - 1);
  const c0 = Math.min(Math.floor(c), d.n - 2);
  const r0 = Math.min(Math.floor(r), d.n - 2);
  const fc = c - c0;
  const fr = r - r0;
  const h = d.heights;
  const n = d.n;
  const a = h[r0 * n + c0] * (1 - fc) + h[r0 * n + c0 + 1] * fc;
  const b = h[(r0 + 1) * n + c0] * (1 - fc) + h[(r0 + 1) * n + c0 + 1] * fc;
  return a * (1 - fr) + b * fr;
}

let gridIndex: BufferAttribute | null = null;

// The cells' triangles and the skirt's, the same for every node.
function nodeIndex(): BufferAttribute {
  if (gridIndex) return gridIndex;
  const idx: number[] = [];
  const at = (c: number, r: number) => r * N + c;
  for (let r = 0; r < N - 1; r++) {
    for (let c = 0; c < N - 1; c++) {
      idx.push(at(c, r), at(c, r + 1), at(c + 1, r), at(c + 1, r), at(c, r + 1), at(c + 1, r + 1));
    }
  }
  // The skirt: each edge's corners again, lowered, after the grid's.
  const edges: number[][] = [
    Array.from({ length: N }, (_, c) => at(c, 0)),
    Array.from({ length: N }, (_, r) => at(N - 1, r)),
    Array.from({ length: N }, (_, c) => at(N - 1 - c, N - 1)),
    Array.from({ length: N }, (_, r) => at(0, N - 1 - r)),
  ];
  let base = N * N;
  for (const e of edges) {
    for (let k = 0; k < N - 1; k++) {
      const a = e[k];
      const b = e[k + 1];
      const a2 = base + k;
      const b2 = base + k + 1;
      idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); // both faces
    }
    base += N;
  }
  gridIndex = new BufferAttribute(new Uint32Array(idx), 1);
  return gridIndex;
}

// A node's corners from its data, in the windshield's frame relative to
// the node's south-west corner: x east, y up from the threshold, z south;
// their texture coordinates in the data's tile (the node is part of it).
function nodeGeometry(node: Node, d: Data, elevM: number): BufferGeometry {
  const offU = (node.x0 - d.x0) / d.size;
  const offV = (node.y0 - d.y0) / d.size;
  const scale = node.size / d.size;
  const step = node.size / (N - 1);
  const skirtM = 10 + node.size * 0.004;
  const count = N * N + 4 * N;
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const hs = new Float32Array(N * N);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) hs[r * N + c] = heightAt(d, node.x0 + c * step, node.y0 + node.size - r * step) - elevM;
  }
  const put = (k: number, c: number, r: number, drop: number) => {
    const h = hs[r * N + c];
    pos[k * 3] = c * step;
    pos[k * 3 + 1] = h - drop;
    pos[k * 3 + 2] = -(node.size - r * step);
    const hl = hs[r * N + Math.max(c - 1, 0)];
    const hr = hs[r * N + Math.min(c + 1, N - 1)];
    const hu = hs[Math.max(r - 1, 0) * N + c];
    const hd = hs[Math.min(r + 1, N - 1) * N + c];
    // ∂h/∂x east, ∂h/∂z south (r grows southward).
    const dx = (hr - hl) / (step * (Math.min(c + 1, N - 1) - Math.max(c - 1, 0)));
    const dz = (hd - hu) / (step * (Math.min(r + 1, N - 1) - Math.max(r - 1, 0)));
    const l = Math.hypot(dx, 1, dz);
    nor[k * 3] = -dx / l;
    nor[k * 3 + 1] = 1 / l;
    nor[k * 3 + 2] = -dz / l;
    uvs[k * 2] = offU + (c / (N - 1)) * scale;
    uvs[k * 2 + 1] = offV + (1 - r / (N - 1)) * scale;
  };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) put(r * N + c, c, r, 0);
  let k = N * N;
  for (let c = 0; c < N; c++) put(k++, c, 0, skirtM);
  for (let r = 0; r < N; r++) put(k++, N - 1, r, skirtM);
  for (let c = 0; c < N; c++) put(k++, N - 1 - c, N - 1, skirtM);
  for (let r = 0; r < N; r++) put(k++, 0, N - 1 - r, skirtM);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("uv", new BufferAttribute(uvs, 2));
  g.setIndex(nodeIndex());
  return g;
}

// The far tile, its own grid of corners, with a hole over the quadtree.
function farGeometry(d: Data, elevM: number, holeHalf: number): BufferGeometry {
  const n = d.n;
  const step = d.size / (n - 1);
  const pos = new Float32Array(n * n * 3);
  const nor = new Float32Array(n * n * 3);
  const uvs = new Float32Array(n * n * 2);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const k = r * n + c;
      pos[k * 3] = c * step;
      pos[k * 3 + 1] = d.heights[k] - elevM;
      pos[k * 3 + 2] = -(d.size - r * step);
      nor[k * 3 + 1] = 1;
      uvs[k * 2] = c / (n - 1);
      uvs[k * 2 + 1] = 1 - r / (n - 1);
    }
  }
  const idx: number[] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const x = d.x0 + (c + 0.5) * step;
      const y = d.y0 + d.size - (r + 0.5) * step;
      if (Math.abs(x) < holeHalf && Math.abs(y) < holeHalf) continue;
      const a = r * n + c;
      idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("uv", new BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

// ---- Materials ----

const grainU = { tex: null as DataTexture | null };

// The satellite's colour, lit by the slopes; with the grain near the eye
// where the cover is known. One a baked tile, shared by the nodes drawing it.
function groundMaterial(d: Data): MeshBasicNodeMaterial {
  if (d.material) return d.material;
  const m = new MeshBasicNodeMaterial();
  const at = uv();
  const sat = texture(d.tex, at).rgb;
  const sun = vec3(SUN.x, SUN.y, SUN.z);
  const lit = clamp(float(1).add(dot(normalWorld, sun).sub(SUN.y).mul(1.4)), 0.55, 1.35);
  let colour = sat.mul(lit).mul(1.08);
  if (d.cover && grainU.tex) {
    const w = texture(d.cover, at).rgb;
    const water = float(1).sub(w.x).sub(w.y).sub(w.z).max(0);
    // Two scales, so neither repeats to the eye: 120 m and 23 m a tile.
    const tex = grainU.tex;
    const by = (scaleM: number, shift: number) => {
      const g = texture(tex, positionWorld.xz.div(scaleM).add(shift));
      return w.x.mul(g.x).add(w.y.mul(g.y)).add(w.z.mul(g.z)).add(water.mul(g.w));
    };
    const coarse = by(120, 0);
    const fine = by(23, 0.37);
    const grain = coarse.mul(1.2).add(fine.mul(0.8));
    const near = smoothstep(4500, 1200, length(positionView));
    colour = colour.mul(mix(float(1), grain, near.mul(0.55)));
  }
  m.colorNode = vec4(colour, 1);
  d.material = m;
  return m;
}

// ---- The ground ----

export class Terrain3D {
  readonly group = new Group();
  // Whether the roots and the far tile are drawn (the plain ground until then).
  ready = false;
  private source: TerrainSource;
  private elevM: number;
  private have = new Set<string>();
  private data = new Map<string, Data>();
  private loading = new Set<string>();
  private missing = new Set<string>(); // failed to load
  private pending = new Map<string, number>(); // wanted this frame: by distance
  private meshes = new Map<string, Mesh>(); // by node, with the data it was built from
  private meshData = new Map<string, string>();
  private far: Mesh | null = null;
  private frame = 0;
  private failed = false;

  constructor(source: TerrainSource) {
    this.source = source;
    this.elevM = source.manifest.threshold.elevationM;
    for (const [l, i, j] of source.manifest.tiles) this.have.add(keyOf(l, i, j));
    grainU.tex ??= grainTexture();
  }

  private tileOf(name: string): { x0: number; y0: number; size: number } {
    if (name === "far") {
      const f = this.source.manifest.far;
      return { x0: f.x0, y0: f.y0, size: f.sizeM };
    }
    const [l, i, j] = name.split("_").map(Number);
    const size = sizeOf(l);
    return { x0: i * size, y0: j * size, size };
  }

  // Wants a baked tile loaded, the nearer first.
  private request(name: string, dist: number) {
    if (this.data.has(name) || this.loading.has(name) || this.missing.has(name)) return;
    this.pending.set(name, Math.min(this.pending.get(name) ?? Infinity, dist));
  }

  // Starts the nearest wanted loads, LOADS_AT_ONCE at a time.
  private pump() {
    while (this.loading.size < LOADS_AT_ONCE && this.pending.size > 0) {
      let best = "";
      let bestD = Infinity;
      for (const [n, d] of this.pending) if (d < bestD) [best, bestD] = [n, d];
      this.pending.delete(best);
      this.loading.add(best);
      this.load(best)
        .catch(() => {
          this.missing.add(best);
          if (best === "far" || best.startsWith(`${ROOT_LEVEL}_`)) this.failed = true;
        })
        .finally(() => this.loading.delete(best));
    }
  }

  private async load(name: string): Promise<void> {
    const url = (f: string) => {
      const u = this.source.url(f);
      if (!u) throw new Error(`no ${f}`);
      return u;
    };
    const level0 = name.startsWith("0_");
    const [tex, hs, cover] = await Promise.all([
      loadTexture(url(`${name}.jpg`), true),
      loadHeights(url(`${name}.h.png`)),
      level0 ? loadTexture(url(`${name.slice(2)}.c.png`), false) : Promise.resolve(null),
    ]);
    this.data.set(name, { name, ...this.tileOf(name), tex, heights: hs.h, n: hs.n, cover, material: null, used: this.frame });
  }

  // The nearest node with a baked tile of its own: the node itself, or an
  // ancestor (its root at the most).
  private sourceOf(level: number, i: number, j: number): string {
    let l = level;
    let a = i;
    let b = j;
    while (l < ROOT_LEVEL && (l < 0 || !this.have.has(keyOf(l, a, b)))) {
      l++;
      a = Math.floor(a / 2);
      b = Math.floor(b / 2);
    }
    return keyOf(l, a, b);
  }

  // Updates the nodes drawn for the eye (the camera's position in the
  // windshield's frame), and loads what they want, the nearest first.
  update(eye: Vector3) {
    if (this.failed) return;
    this.frame++;
    this.pending.clear();
    this.request("far", 0);
    const farData = this.data.get("far");
    if (farData && !this.far) {
      const half = sizeOf(ROOT_LEVEL);
      this.far = new Mesh(farGeometry(farData, this.elevM, half), groundMaterial(farData));
      this.far.position.set(farData.x0, 0, -farData.y0);
      this.far.frustumCulled = false;
      this.group.add(this.far);
    }
    const ex = eye.x;
    const ey = -eye.z; // north
    const eh = eye.y;
    const leaves: { node: Node; src: string }[] = [];
    // `inherited`: the loaded tile the parent draws (null at the roots).
    const visit = (level: number, i: number, j: number, inherited: string | null) => {
      const size = sizeOf(level);
      const x0 = i * size;
      const y0 = j * size;
      const dx = Math.max(x0 - ex, 0, ex - (x0 + size));
      const dy = Math.max(y0 - ey, 0, ey - (y0 + size));
      const dist = Math.hypot(dx, dy, Math.max(eh, 0));
      // Its own tile where it is near enough for its detail to show.
      const own = this.sourceOf(level, i, j);
      let src = inherited;
      if (own !== inherited && (level >= ROOT_LEVEL || dist < TEXTURE_WITHIN_M[Math.max(level, 0)])) {
        if (this.data.has(own)) src = own;
        else this.request(own, dist);
      }
      if (src === null) return; // nothing loaded here yet
      // A finer grid near the eye; under level 0 only on level 0's tiles.
      if (level > MIN_LEVEL && dist < SPLIT * size && (level > 0 || src.startsWith("0_"))) {
        for (const [a, b] of [
          [2 * i, 2 * j],
          [2 * i + 1, 2 * j],
          [2 * i, 2 * j + 1],
          [2 * i + 1, 2 * j + 1],
        ])
          visit(level - 1, a, b, src);
        return;
      }
      leaves.push({ node: { level, i, j, x0, y0, size }, src });
    };
    for (let i = -1; i < 1; i++) for (let j = -1; j < 1; j++) visit(ROOT_LEVEL, i, j, null);
    this.pump();
    const roots = [keyOf(ROOT_LEVEL, -1, -1), keyOf(ROOT_LEVEL, -1, 0), keyOf(ROOT_LEVEL, 0, -1), keyOf(ROOT_LEVEL, 0, 0)];
    if (!farData || !roots.every((r) => this.data.has(r))) return; // still loading: the plain ground
    this.ready = true;

    const want = new Set<string>();
    for (const { node, src } of leaves) {
      const key = keyOf(node.level, node.i, node.j);
      const d = this.data.get(src)!;
      d.used = this.frame;
      want.add(key);
      if (this.meshData.get(key) === src) continue;
      this.dropMesh(key);
      const mesh = new Mesh(nodeGeometry(node, d, this.elevM), groundMaterial(d));
      mesh.position.set(node.x0, 0, -node.y0);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.meshes.set(key, mesh);
      this.meshData.set(key, src);
    }
    for (const key of [...this.meshes.keys()]) if (!want.has(key)) this.dropMesh(key);
    farData.used = this.frame;
    this.evict();
  }

  private dropMesh(key: string) {
    const m = this.meshes.get(key);
    if (!m) return;
    this.group.remove(m);
    m.geometry.dispose(); // the material is the tile's
    this.meshes.delete(key);
    this.meshData.delete(key);
  }

  // The tiles least lately used beyond MAX_DATA, if no node draws them.
  private evict() {
    if (this.data.size <= MAX_DATA) return;
    const inUse = new Set(this.meshData.values());
    const old = [...this.data.values()]
      .filter((d) => d.name !== "far" && !d.name.startsWith(`${ROOT_LEVEL}_`) && !inUse.has(d.name))
      .sort((a, b) => a.used - b.used);
    for (const d of old.slice(0, this.data.size - MAX_DATA)) {
      d.tex.dispose();
      d.cover?.dispose();
      d.material?.dispose();
      this.data.delete(d.name);
    }
  }

  // The ground's height under a point of the windshield's frame, from the
  // finest tile loaded there (null where none is).
  heightAt(x: number, z: number): number | null {
    const y = -z;
    for (const d of [...this.data.values()].sort((a, b) => a.size - b.size)) {
      if (x >= d.x0 && x <= d.x0 + d.size && y >= d.y0 && y <= d.y0 + d.size) return heightAt(d, x, y) - this.elevM;
    }
    return null;
  }

  dispose() {
    for (const key of [...this.meshes.keys()]) this.dropMesh(key);
    this.far?.geometry.dispose();
    for (const d of this.data.values()) {
      d.tex.dispose();
      d.cover?.dispose();
      d.material?.dispose();
    }
    this.data.clear();
  }
}
