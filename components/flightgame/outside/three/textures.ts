// The 3D windshield's textures, painted on canvases when the view opens:
// no image files to ship or license. Each tiles without a seam (the noise
// wraps), and is seeded, so the airport looks the same every time.
import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

// A small seeded random number generator (mulberry32).
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Value noise on a grid `cells` across that wraps, 0..1, smoothly
// interpolated; summed over `octaves` (each twice as fine, half as strong).
function noiseField(size: number, cells: number, octaves: number, seed: number): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o;
    const r = rng(seed + o * 101);
    const grid = new Float32Array(n * n).map(() => r());
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n;
      const y0 = Math.floor(gy);
      const ty = gy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n;
        const x0 = Math.floor(gx);
        const tx = gx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const a = grid[(y0 % n) * n + (x0 % n)];
        const b = grid[(y0 % n) * n + ((x0 + 1) % n)];
        const c = grid[((y0 + 1) % n) * n + (x0 % n)];
        const d = grid[((y0 + 1) % n) * n + ((x0 + 1) % n)];
        out[y * size + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
      }
    }
    total += amp;
    amp /= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function texture(c: HTMLCanvasElement, srgb = true): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

// A colour varied pixel by pixel: rgb × (1 + amount × (noise − ½)), with a
// grain of `grain` on top.
function painted(size: number, rgb: [number, number, number], fields: [Float32Array, number][], grain: number, seed: number) {
  const { c, ctx } = canvas(size, size);
  const img = ctx.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    let k = 1 + grain * (r() - 0.5);
    for (const [f, amount] of fields) k *= 1 + amount * (f[i] - 0.5);
    img.data[i * 4] = Math.min(255, rgb[0] * k);
    img.data[i * 4 + 1] = Math.min(255, rgb[1] * k);
    img.data[i * 4 + 2] = Math.min(255, rgb[2] * k);
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return { c, ctx };
}

// Grass, 30 m a tile: tufts and patches, a touch of dry yellow.
export function grassTexture(): Texture {
  const size = 512;
  const { c, ctx } = painted(size, [84, 100, 64], [[noiseField(size, 8, 4, 11), 0.35], [noiseField(size, 64, 2, 12), 0.25]], 0.18, 13);
  const r = rng(14);
  for (let i = 0; i < 1400; i++) {
    const dry = r() < 0.3;
    ctx.fillStyle = dry ? `rgba(150, 140, 80, ${0.1 + 0.15 * r()})` : `rgba(40, 60, 30, ${0.08 + 0.12 * r()})`;
    const x = r() * size;
    const y = r() * size;
    for (const [dx, dy] of [[0, 0], [-size, 0], [0, -size], [-size, -size]]) ctx.fillRect(x + dx, y + dy, 1 + 2 * r(), 2 + 4 * r());
  }
  return texture(c);
}

// A wood's canopy from above, 64 m a tile: the crowns of its trees, lit
// from one side, in darker and lighter greens.
export function canopyTexture(): Texture {
  const size = 256;
  const { c, ctx } = painted(size, [46, 64, 40], [[noiseField(size, 4, 3, 71), 0.4]], 0.1, 72);
  const r = rng(73);
  for (let i = 0; i < 240; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = 9 + r() * 12;
    const g = 0.75 + 0.5 * r();
    const shade = (k: number, rgb: number[]) => rgb.map((v) => Math.round(v * g * k)).join(", ");
    // Drawn again across the edges it crosses, so the tile has no seam.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const [cx, cy] = [x + dx, y + dy];
        if (cx < -rad || cx > size + rad || cy < -rad || cy > size + rad) continue;
        const grad = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, rad * 0.1, cx, cy, rad);
        grad.addColorStop(0, `rgba(${shade(1, [92, 120, 66])}, 0.95)`);
        grad.addColorStop(0.7, `rgba(${shade(1, [54, 78, 42])}, 0.9)`);
        grad.addColorStop(1, "rgba(28, 42, 24, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return texture(c);
}

// The land beyond the airport, 8 km a tile, as tints round 1 (grey 128 =
// no change): fields of different crops and fallow, wooded patches.
export function landTexture(): Texture {
  const size = 512;
  const { c, ctx } = canvas(size, size);
  ctx.fillStyle = "rgb(128, 128, 128)";
  ctx.fillRect(0, 0, size, size);
  const r = rng(21);
  const tints = [
    [110, 134, 100], // lush
    [150, 142, 100], // dry grass
    [168, 132, 100], // ploughed
    [124, 140, 108],
    [96, 112, 92], // dark pasture
    [166, 158, 104], // stubble
    [128, 128, 128]
  ];
  // Fields: rotated quadrilaterals, a few hundred metres across.
  for (let i = 0; i < 260; i++) {
    const [tr, tg, tb] = tints[Math.floor(r() * tints.length)];
    ctx.fillStyle = `rgb(${tr}, ${tg}, ${tb})`;
    const x = r() * size;
    const y = r() * size;
    const w = 8 + r() * 26;
    const h = 8 + r() * 22;
    const a = (r() - 0.5) * 0.5;
    for (const [dx, dy] of [[0, 0], [-size, 0], [0, -size], [-size, -size], [size, 0], [0, size]]) {
      ctx.save();
      ctx.translate(x + dx, y + dy);
      ctx.rotate(a);
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }
  // Hedges between them.
  ctx.strokeStyle = "rgba(70, 90, 60, 0.5)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 160; i++) {
    const x = r() * size;
    const y = r() * size;
    const a = r() * Math.PI;
    const l = 10 + r() * 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  // Soften the whole, with a broad variation over it.
  const img = ctx.getImageData(0, 0, size, size);
  const broad = noiseField(size, 4, 3, 22);
  for (let i = 0; i < size * size; i++) {
    const k = 0.9 + 0.2 * broad[i];
    for (let j = 0; j < 3; j++) img.data[i * 4 + j] = Math.min(255, img.data[i * 4 + j] * k);
  }
  ctx.putImageData(img, 0, 0);
  return texture(c, false);
}

// The countryside's fields (countryside3d.ts), as greys round 0.92 that
// their crops' colours tint, as the Unity windshield's Mottle: 40 m a tile,
// tufts and patches.
export function fieldTexture(): Texture {
  const size = 256;
  const { c, ctx } = painted(size, [235, 235, 235], [[noiseField(size, 5, 3, 51), 0.16], [noiseField(size, 17, 2, 52), 0.12]], 0.08, 53);
  const r = rng(54);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = r() < 0.5 ? `rgba(255, 255, 230, ${0.05 + 0.06 * r()})` : `rgba(40, 50, 30, ${0.05 + 0.07 * r()})`;
    const x = r() * size;
    const y = r() * size;
    for (const [dx, dy] of [[0, 0], [-size, 0], [0, -size], [-size, -size]]) ctx.fillRect(x + dx, y + dy, 1 + 3 * r(), 1 + 3 * r());
  }
  return texture(c);
}

// A crop's rows and a mower's swathes, 24 m a tile across (u), as the
// Unity windshield's Rows: stripes lighter and darker, the tramlines.
export function rowsTexture(): Texture {
  const size = 256;
  const { c, ctx } = painted(size, [235, 235, 235], [[noiseField(size, 5, 3, 61), 0.1]], 0.06, 62);
  const img = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let g = 0.95 + 0.07 * Math.sin(u * Math.PI * 2 * 3);
      const t1 = (u - 0.47) / 0.012;
      const t2 = (u - 0.53) / 0.012;
      g -= 0.09 * (Math.exp(-t1 * t1) + Math.exp(-t2 * t2));
      const i = (y * size + x) * 4;
      for (let j = 0; j < 3; j++) img.data[i + j] = Math.min(255, img.data[i + j] * g);
    }
  }
  ctx.putImageData(img, 0, 0);
  return texture(c);
}

// Asphalt, 20 m a tile: fine aggregate, darker and lighter patches.
export function asphaltTexture(): Texture {
  const size = 512;
  const { c } = painted(size, [74, 77, 82], [[noiseField(size, 4, 4, 31), 0.22], [noiseField(size, 128, 1, 32), 0.2]], 0.22, 33);
  return texture(c);
}

// Concrete, 20 m a tile: slabs 5 m square with dark joints.
export function concreteTexture(): Texture {
  const size = 512;
  const { c, ctx } = painted(size, [168, 168, 160], [[noiseField(size, 4, 4, 41), 0.16], [noiseField(size, 128, 1, 42), 0.1]], 0.1, 43);
  ctx.fillStyle = "rgba(60, 60, 55, 0.55)";
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(k * 128, 0, 2, size);
    ctx.fillRect(0, k * 128, size, 2);
  }
  return texture(c);
}

// Rubber from the tyres in the touchdown zone, as alpha: across the runway
// (u, 24 m) the main gears' tracks either side and the nose gear's down
// the middle, streaked along it (v).
export function rubberTexture(): Texture {
  const w = 128;
  const h = 512;
  const { c, ctx } = canvas(w, h);
  const img = ctx.createImageData(w, h);
  const streak = noiseField(h, 32, 3, 51);
  const r = rng(52);
  const cols = Array.from({ length: w }, () => r());
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const m = (x / w - 0.5) * 24; // metres from the centreline
      const track = (d: number, s: number) => Math.exp(-((m - d) ** 2) / (2 * s * s));
      const a = Math.max(track(-3.8, 2.2), track(3.8, 2.2), 0.5 * track(0, 1.2), 0.3 * track(0, 7));
      // The noise stretched along the runway: streaks.
      const v = a * (0.4 + 0.6 * streak[Math.floor(y / 8) * h + x * 4]) * (0.75 + 0.5 * cols[x]);
      img.data[(y * w + x) * 4 + 0] = 20;
      img.data[(y * w + x) * 4 + 1] = 20;
      img.data[(y * w + x) * 4 + 2] = 22;
      img.data[(y * w + x) * 4 + 3] = Math.min(255, 150 * v);
    }
  }
  ctx.putImageData(img, 0, 0);
  return texture(c);
}

// The runway's designator, white on clear: "09" read from the approach.
export function designatorTexture(text: string): Texture {
  const { c, ctx } = canvas(256, 512);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 300px Helvetica, Arial, sans-serif";
  ctx.save();
  ctx.translate(128, 256);
  ctx.scale(0.42, 1.65);
  ctx.fillText(text, 0, 0);
  ctx.restore();
  const t = texture(c);
  t.anisotropy = 8; // read from short final, at a grazing angle
  return t;
}

// A terminal's front, 40 m a tile across, its height top to bottom: two
// bands of glass under a fascia, with mullions.
export function facadeTexture(): Texture {
  const { c, ctx } = canvas(512, 256);
  ctx.fillStyle = "#c9ccce";
  ctx.fillRect(0, 0, 512, 256);
  for (const [y0, y1] of [
    [40, 120],
    [150, 236],
  ]) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, "#5d7486");
    g.addColorStop(0.5, "#3a4e5e");
    g.addColorStop(1, "#2a3946");
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, 512, y1 - y0);
    ctx.fillStyle = "rgba(220, 225, 228, 0.9)";
    for (let x = 0; x < 512; x += 32) ctx.fillRect(x, y0, 3, y1 - y0);
  }
  ctx.fillStyle = "#9da3a7";
  ctx.fillRect(0, 0, 512, 14);
  return texture(c);
}

// A hangar's side: corrugated cladding in vertical stripes.
export function claddingTexture(): Texture {
  const { c, ctx } = canvas(256, 256);
  ctx.fillStyle = "#b8bec3";
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = "rgba(90, 100, 110, 0.18)";
    ctx.fillRect(x, 0, 3, 256);
  }
  ctx.fillStyle = "rgba(60, 70, 80, 0.25)";
  ctx.fillRect(0, 236, 256, 20);
  return texture(c);
}

// The cloud's base, seen from under it, 2 km a tile: tints round 1.
export function cloudTexture(): Texture {
  const size = 256;
  const { c } = painted(size, [128, 128, 128], [[noiseField(size, 4, 5, 61), 0.45], [noiseField(size, 16, 3, 62), 0.25]], 0.02, 63);
  return texture(c, false);
}

// A curtain wall of glass (the terminal's), 24 m a tile across and one
// storey, 8 m, top to bottom: tinted panes catching the sky, lighter at
// the top, mullions every 1.5 m, a transom and the floor's spandrel, a few
// panes darker (blinds) or brighter (the sun).
export function curtainWallTexture(): Texture {
  const W = 512;
  const H = 256;
  const { c, ctx } = canvas(W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#9fb8c9");
  sky.addColorStop(0.45, "#5f7d93");
  sky.addColorStop(1, "#33495a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const pane = W / 16; // 1.5 m
  const r = rng(91);
  for (let k = 0; k < 16; k++) {
    const u = r();
    if (u < 0.18) {
      ctx.fillStyle = `rgba(20, 30, 38, ${0.25 + 0.25 * r()})`;
      ctx.fillRect(k * pane, 0, pane, H);
    } else if (u > 0.9) {
      ctx.fillStyle = `rgba(230, 240, 246, ${0.15 + 0.15 * r()})`;
      ctx.fillRect(k * pane, 0, pane, H);
    }
  }
  // A diagonal sheen across the panes.
  const sheen = ctx.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0.2, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.12)");
  sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d4d9dc";
  for (let k = 0; k <= 16; k++) ctx.fillRect(k * pane - 2, 0, 4, H);
  ctx.fillRect(0, Math.round(H * 0.62), W, 3);
  ctx.fillStyle = "#aeb5ba";
  ctx.fillRect(0, H - 22, W, 22); // the spandrel at the floor below
  ctx.fillStyle = "#d4d9dc";
  ctx.fillRect(0, 0, W, 5);
  return texture(c);
}

// A building's plain base, 20 m a tile across, one storey (5 m): dark
// cladding panels, a service door or two.
export function serviceTexture(): Texture {
  const { c, ctx } = canvas(256, 64);
  ctx.fillStyle = "#6f777d";
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = "rgba(30, 36, 40, 0.35)";
  for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 2, 64);
  ctx.fillStyle = "#4b5257";
  ctx.fillRect(40, 18, 34, 46);
  ctx.fillRect(170, 26, 22, 38);
  ctx.fillStyle = "#c6ccd0";
  ctx.fillRect(0, 0, 256, 4);
  return texture(c);
}

// The taxiways' signs on one canvas: each `text` on a cell of its own, red
// with white letters (a runway's: mandatory) or black with yellow letters
// in a yellow frame (a location); `rects` where each lies (u0, v0, u1, v1).
export type SignKind = "runway" | "location";
export function signAtlas(signs: { text: string; kind: SignKind }[]): { texture: Texture; rects: [number, number, number, number][] } {
  const CW = 256;
  const CH = 96;
  const cols = 4;
  const rows = Math.max(1, Math.ceil(signs.length / cols));
  const { c, ctx } = canvas(CW * cols, CH * rows);
  ctx.fillStyle = "#1c1c1c";
  ctx.fillRect(0, 0, c.width, c.height);
  const rects: [number, number, number, number][] = [];
  signs.forEach(({ text, kind }, i) => {
    const x = (i % cols) * CW;
    const y = Math.floor(i / cols) * CH;
    ctx.fillStyle = kind === "runway" ? "#c4232b" : "#141414";
    ctx.fillRect(x + 2, y + 2, CW - 4, CH - 4);
    if (kind === "location") {
      ctx.strokeStyle = "#f5c518";
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 12, y + 12, CW - 24, CH - 24);
    }
    ctx.fillStyle = kind === "runway" ? "#ffffff" : "#f5c518";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 64px Helvetica, Arial, sans-serif";
    ctx.fillText(text, x + CW / 2, y + CH / 2 + 3);
    // Flipped: the canvas's top is the texture's top (flipY).
    rects.push([x / c.width, 1 - (y + CH) / c.height, (x + CW) / c.width, 1 - y / c.height]);
  });
  return { texture: texture(c), rects };
}

// ---- Home's still only (airport.ts's `still`; 9 Dec 2026) ----

// An apron of concrete slabs, 20 m a tile: 5 m slabs each a shade of its
// own (a few newer, lighter), dark joints and their sealant, oil and fuel
// stains, faint tyre marks, a fine grain.
export function apronTexture(): Texture {
  const size = 512;
  const slab = size / 4;
  const { c, ctx } = painted(size, [182, 180, 172], [[noiseField(size, 4, 4, 141), 0.12], [noiseField(size, 128, 1, 142), 0.08]], 0.08, 143);
  const r = rng(144);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const u = r();
      ctx.fillStyle = u < 0.15 ? `rgba(236, 232, 220, ${0.18 + 0.1 * r()})` : `rgba(${u < 0.5 ? "70, 70, 64" : "255, 252, 240"}, ${0.03 + 0.05 * r()})`;
      ctx.fillRect(i * slab, j * slab, slab, slab);
    }
  }
  // Stains, soft at their edges, wrapped round the tile's sides.
  const stain = (x: number, y: number, rad: number, a: number) => {
    for (const [dx, dy] of [[0, 0], [-size, 0], [size, 0], [0, -size], [0, size]]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
      g.addColorStop(0, `rgba(38, 36, 32, ${a})`);
      g.addColorStop(1, "rgba(38, 36, 32, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, rad, rad * (0.5 + 0.5 * r()), r() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  for (let k = 0; k < 14; k++) stain(r() * size, r() * size, 6 + 26 * r(), 0.06 + 0.16 * r());
  // Tyre marks: faint dark streaks, mostly one way.
  ctx.strokeStyle = "rgba(30, 30, 28, 0.07)";
  for (let k = 0; k < 10; k++) {
    const x = r() * size;
    ctx.lineWidth = 3 + 4 * r();
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 30 * (r() - 0.5), size / 3, x + 40 * (r() - 0.5), (2 * size) / 3, x + 20 * (r() - 0.5), size);
    ctx.stroke();
  }
  // The joints: sealant, then the joint in it.
  ctx.fillStyle = "rgba(52, 50, 46, 0.35)";
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(k * slab - 2, 0, 5, size);
    ctx.fillRect(0, k * slab - 2, size, 5);
  }
  ctx.fillStyle = "rgba(40, 38, 34, 0.7)";
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(k * slab, 0, 1.5, size);
    ctx.fillRect(0, k * slab, size, 1.5);
  }
  return texture(c);
}

// An airfield's grass, 30 m a tile: a mown lawn's greens with clumps,
// lighter and yellower dry patches and darker damp ones, clover's
// specks.
export function stillGrassTexture(): Texture {
  const size = 512;
  const { c, ctx } = painted(
    size,
    [92, 112, 60],
    [
      [noiseField(size, 6, 4, 151), 0.3],
      [noiseField(size, 32, 3, 152), 0.22],
      [noiseField(size, 128, 1, 153), 0.16],
    ],
    0.14,
    154,
  );
  const dry = noiseField(size, 5, 3, 155);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    // Toward straw where the dry field is high.
    const t = Math.max(0, (dry[i] - 0.58) * 2.2);
    img.data[i * 4] += (150 - img.data[i * 4]) * t * 0.6;
    img.data[i * 4 + 1] += (138 - img.data[i * 4 + 1]) * t * 0.5;
    img.data[i * 4 + 2] += (78 - img.data[i * 4 + 2]) * t * 0.5;
  }
  ctx.putImageData(img, 0, 0);
  const r = rng(156);
  for (let i = 0; i < 2600; i++) {
    const u = r();
    ctx.fillStyle =
      u < 0.4 ? `rgba(48, 70, 34, ${0.1 + 0.15 * r()})` : u < 0.75 ? `rgba(160, 170, 96, ${0.08 + 0.12 * r()})` : `rgba(210, 214, 190, ${0.05 + 0.08 * r()})`;
    const x = r() * size;
    const y = r() * size;
    for (const [dx, dy] of [[0, 0], [-size, 0], [0, -size], [-size, -size]]) ctx.fillRect(x + dx, y + dy, 1 + 2 * r(), 1 + 3 * r());
  }
  return texture(c);
}
