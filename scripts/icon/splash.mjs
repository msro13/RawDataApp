// Draws the layers the animated splash moves (components/splash) from the
// app's icon, the user's own from Icon Composer (assets/icon/AppIconMinimal.icon,
// 14 Dec 2026): its blue gradient, the aircraft symbol (the two wings and the
// centre square, black glass rimmed in gold) and the green bird over it, each
// where icon.json puts it. The splash before (8 Dec 2026) was cut from the
// picture of the attitude sphere by splash.py; this one is drawn from the
// icon's own vectors, so the layers at rest are the icon.
//
// Icon Composer's glass is drawn by iOS; here it is imitated: each piece is
// its fill (icon.json's colours), a soft shadow under it (the bird's
// neutral, the symbol's in its own colour), a fine light along its top-left
// edges and a fainter one along its bottom-right, as the glass's specular
// light has it. The light appearance (the blue gradient) is the one drawn:
// the dark one's field is black, the splash's own backdrop.
//
// Writes:
// - assets/images/splash/: field.png (the gradient), wingL, wingR, square
//   and bird.png (each piece with its shadow), their glows (glow-*.png, the
//   light that flashes as each lands), halo.png (the light round the icon
//   on the backdrop) and glint.png (the light that sweeps across the glass);
// - assets/images/splash-icon.png: the icon whole, its corners rounded, for
//   the native splash (app.json), which the animated one takes over from;
// - components/splash/layers.data.ts: where each layer sits, in the icon's
//   1024 units.
//
//   NODE_PATH=$(npm root -g) node scripts/icon/splash.mjs
//
// Playwright and its Chromium are not the app's dependencies: the cloud
// sessions have them installed globally (hence NODE_PATH).
import { Buffer } from "node:buffer";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const ICON = join(root, "assets/icon/AppIconMinimal.icon");
const OUT = join(root, "assets/images/splash");
const N = 1024;
const C = N / 2;

// iOS's corner on the icon (components/splash/timeline.ts, SPLASH_CORNER).
const CORNER = 0.224;
// Room round the icon for what a piece's shadow or glow spills past it
// (icon units).
const MARGIN = 72;
// The glass's light and shade (icon units): the shadow's blur and drop, the
// specular edge's width.
const SHADOW = { blur: 10, dy: 12 };
const EDGE = 4;
// The glows: their blur (icon units) and colours.
const GLOW = { blur: 16, wings: "#FFC43A", square: "#FFCC48", bird: "#54FF74" };
// The halo: its width in icons, and its lights (x, y and radius in icon
// widths, the colour, the strength): the field's blue above, its light
// below, the rim's gold at the wings' ends, the bird's green by the bird.
const HALO_SPAN = 2.3;
const HALO = [
  [0.5, 0.08, 0.7, [24, 150, 230], 0.62],
  [0.5, 0.95, 0.62, [150, 200, 220], 0.36],
  [0.02, 0.6, 0.36, [255, 190, 40], 0.5],
  [0.98, 0.6, 0.36, [255, 190, 40], 0.5],
  [0.72, 0.26, 0.38, [70, 255, 110], 0.42],
  [0.08, 0.08, 0.4, [60, 200, 255], 0.3],
  [0.92, 0.94, 0.4, [255, 150, 60], 0.26],
];

const icon = JSON.parse(readFileSync(join(ICON, "icon.json"), "utf8"));

// A colour of icon.json ("srgb:r,g,b,a" or "display-p3:…") as CSS.
function css(c) {
  const [space, values] = c.split(":");
  const [r, g, b, a] = values.split(",").map(Number);
  return space === "display-p3" ? `color(display-p3 ${r} ${g} ${b} / ${a})` : `rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`;
}

// A layer's shapes (the SVG's own group, its fill left to the caller) and
// where icon.json puts it: scaled about the canvas's middle and moved, by
// the layer and then by its group.
function layer(groupName, layerName) {
  const group = icon.groups.find((g) => g.name === groupName);
  const l = group.layers.find((x) => x["image-name"] === `${layerName}.svg`);
  const svg = readFileSync(join(ICON, "Assets", `${layerName}.svg`), "utf8");
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const g = inner.match(/^<g transform="([^"]+)">([\s\S]*)<\/g>$/);
  const shapes = g[2].match(/<(path|rect)[^>]*\/>/g);
  const gs = group.position?.scale ?? 1;
  const [gx, gy] = group.position?.["translation-in-points"] ?? [0, 0];
  const ls = l.position?.scale ?? 1;
  const [lx, ly] = l.position?.["translation-in-points"] ?? [0, 0];
  const s = gs * ls;
  const tx = C + gs * lx + gx;
  const ty = C + gs * ly + gy;
  return {
    transform: `translate(${tx} ${ty}) scale(${s}) translate(${-C} ${-C}) ${g[1]}`,
    // A point of the SVG's own group to the icon's units.
    map: (x, y) => {
      const m = g[1].match(/matrix\(([^)]+)\)/)[1].split(/\s+/).map(Number);
      const px = m[0] * x + m[4];
      const py = m[3] * y + m[5];
      return [tx + s * (px - C), ty + s * (py - C)];
    },
    shapes,
    layer: l,
  };
}

const bird = layer("sky and flight path", "bird");
const core = layer("aircraft symbol", "core");
const rim = layer("aircraft symbol", "rim");

// The shapes with their fill replaced.
const paint = (shapes, fill) => shapes.map((s) => s.replace(/fill="[^"]*"/, `fill="${fill}"`)).join("");
const placed = (l, shapes, fill) => `<g transform="${l.transform}">${paint(shapes, fill)}</g>`;

// The pieces: each one's shapes, as its outline (for the shadow, the
// glass's edge and the glow) and as drawn.
const SYMBOL = { wingL: 0, wingR: 1, square: 2 };
function outline(piece, fill) {
  if (piece === "bird") return placed(bird, bird.shapes, fill);
  return placed(rim, [rim.shapes[SYMBOL[piece]]], fill);
}
function body(piece) {
  if (piece === "bird") return placed(bird, bird.shapes, "url(#birdFill)");
  const i = SYMBOL[piece];
  return placed(rim, [rim.shapes[i]], "url(#rimFill)") + placed(core, [core.shapes[i]], "#080808");
}

// Where the symbol and the bird lie (icon units), for their gradients.
const symbolTop = rim.map(0, 0)[1];
const symbolFoot = rim.map(0, 236)[1];
const birdTop = bird.map(240, -225)[1];
const birdFoot = bird.map(240, -45)[1];
const birdLeft = bird.map(80, 0)[0];
const birdRight = bird.map(400, 0)[0];
// The bird's ring's middle: what it banks about.
const birdPivot = bird.map(240, -105);

const fieldFill = icon["fill-specializations"].find((f) => f.appearance === "light").value["linear-gradient"];
const rimFill = rim.layer.fill["linear-gradient"];
const birdFill = bird.layer.fill["linear-gradient"];
const birdOrient = bird.layer.fill.orientation;
const lerp = (a, b, u) => a + (b - a) * u;

const defs = `
<defs>
  <linearGradient id="fieldFill" x1="0" y1="0" x2="0" y2="${N}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${css(fieldFill[0])}"/><stop offset="1" stop-color="${css(fieldFill[1])}"/>
  </linearGradient>
  <linearGradient id="rimFill" x1="0" y1="${symbolTop}" x2="0" y2="${symbolFoot}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${css(rimFill[0])}"/><stop offset="1" stop-color="${css(rimFill[1])}"/>
  </linearGradient>
  <linearGradient id="birdFill" gradientUnits="userSpaceOnUse"
    x1="${lerp(birdLeft, birdRight, birdOrient.start.x)}" y1="${lerp(birdTop, birdFoot, birdOrient.start.y)}"
    x2="${lerp(birdLeft, birdRight, birdOrient.stop.x)}" y2="${lerp(birdTop, birdFoot, birdOrient.stop.y)}">
    <stop offset="0" stop-color="${css(birdFill[0]).replace(/[\d.]+\)$/, "0.78)")}"/>
    <stop offset="1" stop-color="${css(birdFill[1]).replace(/[\d.]+\)$/, "0.94)")}"/>
  </linearGradient>
  <filter id="shadowBird" filterUnits="userSpaceOnUse" x="${-MARGIN}" y="${-MARGIN}" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}">
    <feGaussianBlur in="SourceAlpha" stdDeviation="${SHADOW.blur}"/><feOffset dy="${SHADOW.dy}" result="b"/>
    <feFlood flood-color="#001a2e" flood-opacity="0.42"/><feComposite in2="b" operator="in"/>
  </filter>
  <filter id="shadowSymbol" filterUnits="userSpaceOnUse" x="${-MARGIN}" y="${-MARGIN}" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}">
    <feGaussianBlur in="SourceAlpha" stdDeviation="${SHADOW.blur}"/><feOffset dy="${SHADOW.dy}" result="b"/>
    <feFlood flood-color="#2a1d00" flood-opacity="0.5"/><feComposite in2="b" operator="in"/>
  </filter>
  <filter id="edge" filterUnits="userSpaceOnUse" x="${-MARGIN}" y="${-MARGIN}" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}">
    <feOffset in="SourceAlpha" dx="${EDGE * 0.6}" dy="${EDGE}" result="down"/>
    <feComposite in="SourceAlpha" in2="down" operator="out" result="top"/>
    <feGaussianBlur in="top" stdDeviation="1.2" result="topSoft"/>
    <feComposite in="topSoft" in2="SourceAlpha" operator="in" result="topIn"/>
    <feFlood flood-color="#ffffff" flood-opacity="0.78"/><feComposite in2="topIn" operator="in" result="lit"/>
    <feOffset in="SourceAlpha" dx="${-EDGE * 0.5}" dy="${-EDGE * 0.8}" result="up"/>
    <feComposite in="SourceAlpha" in2="up" operator="out" result="foot"/>
    <feGaussianBlur in="foot" stdDeviation="1.2" result="footSoft"/>
    <feComposite in="footSoft" in2="SourceAlpha" operator="in" result="footIn"/>
    <feFlood flood-color="#ffffff" flood-opacity="0.3"/><feComposite in2="footIn" operator="in" result="lit2"/>
    <feMerge><feMergeNode in="lit"/><feMergeNode in="lit2"/></feMerge>
  </filter>
  <filter id="glow" filterUnits="userSpaceOnUse" x="${-MARGIN}" y="${-MARGIN}" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}">
    <feGaussianBlur in="SourceGraphic" stdDeviation="${GLOW.blur}" result="wide"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="${GLOW.blur / 3}" result="near"/>
    <feMerge><feMergeNode in="wide"/><feMergeNode in="wide"/><feMergeNode in="near"/></feMerge>
  </filter>
</defs>`;

const svg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}" viewBox="${-MARGIN} ${-MARGIN} ${N + 2 * MARGIN} ${N + 2 * MARGIN}">${defs}${content}</svg>`;

function pieceSvg(piece) {
  const shadow = piece === "bird" ? "shadowBird" : "shadowSymbol";
  // The core's own edge lit faintly, inside the gold.
  const coreEdge =
    piece === "bird" ? "" : `<g filter="url(#edge)" opacity="0.45">${placed(core, [core.shapes[SYMBOL[piece]]], "#000")}</g>`;
  return svg(
    `<g filter="url(#${shadow})">${outline(piece, "#000")}</g>${body(piece)}${coreEdge}<g filter="url(#edge)">${outline(piece, "#000")}</g>`
  );
}
const glowColour = (piece) => (piece === "bird" ? GLOW.bird : piece === "square" ? GLOW.square : GLOW.wings);
const glowSvg = (piece) => svg(`<g filter="url(#glow)">${outline(piece, glowColour(piece))}</g>`);
const fieldSvg = svg(`<rect x="0" y="0" width="${N}" height="${N}" fill="url(#fieldFill)"/>`);

const PIECES = ["wingL", "wingR", "square", "bird"];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<html><body></body></html>");

// Draws an SVG at `scale` pixels per icon unit, crops it to what it paints
// (or keeps it whole) and returns the PNG and its rect in icon units.
const render = (svgText, scale, crop) =>
  page.evaluate(
    async ({ svgText, scale, crop, MARGIN, N }) => {
      const img = new Image();
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgText)));
      await img.decode();
      const size = Math.round((N + 2 * MARGIN) * scale);
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, size, size);
      let [x0, y0, x1, y1] = [0, 0, size, size];
      if (crop) {
        const d = g.getImageData(0, 0, size, size).data;
        [x0, y0, x1, y1] = [size, size, 0, 0];
        for (let y = 0; y < size; y++)
          for (let x = 0; x < size; x++)
            if (d[(y * size + x) * 4 + 3] > 1) {
              if (x < x0) x0 = x;
              if (y < y0) y0 = y;
              if (x + 1 > x1) x1 = x + 1;
              if (y + 1 > y1) y1 = y + 1;
            }
      } else {
        const m = Math.round(MARGIN * scale);
        [x0, y0, x1, y1] = [m, m, size - m, size - m];
      }
      const out = document.createElement("canvas");
      out.width = x1 - x0;
      out.height = y1 - y0;
      out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      const rect = [x0 / scale - MARGIN, y0 / scale - MARGIN, x1 / scale - MARGIN, y1 / scale - MARGIN].map((v) => Math.round(v));
      return { png: out.toDataURL("image/png").split(",")[1], rect };
    },
    { svgText, scale, crop, MARGIN, N }
  );

const save = (name, png) => writeFileSync(join(OUT, name), Buffer.from(png, "base64"));

const rects = {};
const glows = {};
const field = await render(fieldSvg, 0.5, false);
save("field.png", field.png);
rects.field = field.rect;
for (const p of PIECES) {
  const r = await render(pieceSvg(p), 1, true);
  save(`${p}.png`, r.png);
  rects[p] = r.rect;
  const gl = await render(glowSvg(p), 0.5, true);
  save(`glow-${p}.png`, gl.png);
  glows[p] = gl.rect;
}

// The icon whole, its corners rounded, for the native splash: the field and
// the pieces as the animated splash lays them at rest.
const still = await page.evaluate(
  async ({ layers, N, CORNER }) => {
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d");
    g.beginPath();
    g.roundRect(0, 0, N, N, CORNER * N);
    g.clip();
    for (const { png, rect } of layers) {
      const img = new Image();
      img.src = "data:image/png;base64," + png;
      await img.decode();
      g.drawImage(img, rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1]);
    }
    return c.toDataURL("image/png").split(",")[1];
  },
  {
    layers: ["field", ...PIECES].map((p) => ({
      png: readFileSync(join(OUT, `${p}.png`)).toString("base64"),
      rect: rects[p],
    })),
    N,
    CORNER,
  }
);
writeFileSync(join(root, "assets/images/splash-icon.png"), Buffer.from(still, "base64"));

// The halo: soft lights that light the black backdrop as a screen does,
// kept as colour of the least opacity that gives that over black, fading to
// nothing at the image's edges.
const halo = await page.evaluate(
  ({ HALO, HALO_SPAN }) => {
    const S = 512;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    const img = g.createImageData(S, S);
    const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    for (let j = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        const x = ((i + 0.5) / S) * HALO_SPAN - (HALO_SPAN - 1) / 2;
        const y = ((j + 0.5) / S) * HALO_SPAN - (HALO_SPAN - 1) / 2;
        let lit = [0, 0, 0];
        for (const [bx, by, r, col, k] of HALO) {
          const w = k * Math.exp((-2 * ((x - bx) ** 2 + (y - by) ** 2)) / (r * r));
          lit = lit.map((v, n) => 1 - (1 - v) * (1 - (w * col[n]) / 255));
        }
        const edge = smooth(Math.min(i, j, S - 1 - i, S - 1 - j) / (S * 0.1));
        lit = lit.map((v) => v * edge);
        const a = Math.max(...lit);
        const o = (j * S + i) * 4;
        for (let n = 0; n < 3; n++) img.data[o + n] = a > 0 ? Math.round((lit[n] / a) * 255) : 0;
        img.data[o + 3] = Math.round(a * 255);
      }
    g.putImageData(img, 0, 0);
    return c.toDataURL("image/png").split(",")[1];
  },
  { HALO, HALO_SPAN }
);
save("halo.png", halo);
const lo = Math.round((-(HALO_SPAN - 1) / 2) * N);
const haloRect = [lo, lo, N - lo, N - lo];

// The glint: a soft white band with a brighter core, across its width
// (stretched along its length).
const glint = await page.evaluate(() => {
  const w = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = 8;
  const g = c.getContext("2d");
  const img = g.createImageData(w, 8);
  for (let i = 0; i < w; i++) {
    const x = ((i + 0.5) / w) * 2 - 1;
    const a = 0.55 * Math.exp(-((x / 0.42) ** 2) * 2.5) + 0.45 * Math.exp(-((x / 0.08) ** 2) * 2.5);
    for (let j = 0; j < 8; j++) {
      const o = (j * w + i) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
      img.data[o + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL("image/png").split(",")[1];
});
save("glint.png", glint);
await browser.close();

const tuple = (r) => `[${r.join(", ")}]`;
const lines = [
  "// Made by scripts/icon/splash.mjs from assets/icon/AppIconMinimal.icon:",
  "// where each of the splash's layers sits, in the icon's 1024 units (left,",
  "// top, right, bottom). Do not edit: run the script.",
  "",
  `export const ICON_UNITS = ${N};`,
  "// The bird's ring's middle, which it banks about.",
  `export const BIRD_PIVOT = { x: ${Math.round(birdPivot[0])}, y: ${Math.round(birdPivot[1])} };`,
  "",
  "export const RECTS = {",
  ...["field", ...PIECES].map((p) => `  ${p}: ${tuple(rects[p])},`),
  "} as const;",
  "",
  "export const GLOW_RECTS = {",
  ...PIECES.map((p) => `  ${p}: ${tuple(glows[p])},`),
  "} as const;",
  "",
  `export const HALO_RECT = ${tuple(haloRect)} as const;`,
  "",
];
writeFileSync(join(root, "components/splash/layers.data.ts"), lines.join("\n"));
console.log({ rects, glows, haloRect, birdPivot });
