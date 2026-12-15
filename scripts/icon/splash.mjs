// Render the app’s Icon Composer vectors for Android, web and the splash.
// iOS supplies its own glass. In PNGs, soft shadows, translucent fills and
// narrow highlights pick up the colours on either side of the horizon.
//
// Run with Playwright and Chromium available, e.g.
// NODE_PATH=$(npm root -g) node scripts/icon/splash.mjs
// Set CHROME_CHANNEL=chrome to use a local Chrome installation.
import { Buffer } from "node:buffer";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const ICON = join(root, "assets/icon/AppIconHorizon.icon");
const OUT = join(root, "assets/images/splash");
const N = 1024;
const CORNER = 0.224; // components/splash/timeline.ts
const MARGIN = 72; // room for the glows
const EDGE = 7;
const GLOW = { blur: 16, marks: "#96E8FF", pointer: "#FFCB31", bird: "#EEFAFF" };
const HALO_SPAN = 2.3;
// Position, radius, colour and intensity of the light on the launch backdrop.
const HALO = [
  [0.5, 0.08, 0.7, [12, 88, 255], 0.74],
  [0.5, 0.95, 0.62, [255, 65, 18], 0.56],
  [0.02, 0.54, 0.42, [45, 197, 255], 0.65],
  [0.98, 0.56, 0.44, [255, 158, 56], 0.64],
];

const icon = JSON.parse(readFileSync(join(ICON, "icon.json"), "utf8"));
const layers = icon.groups.flatMap((group) => group.layers);
const shapes = Object.fromEntries(layers.map((layer) => {
  const svg = readFileSync(join(ICON, "Assets", layer["image-name"]), "utf8");
  return [layer.name, svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim()];
}));

// The bank scale slides apart at the centre. The bird's local origin
// is the centre of the ring that stays fixed as the bird rolls.
const pieces = {
  marksL: '<use href="#left"/>',
  marksR: '<use href="#right"/>',
  pointer: shapes.index,
  bird: shapes.bird,
};
const PIECES = Object.keys(pieces);
const birdPivot = shapes.bird.match(/translate\(([\d.]+) ([\d.]+)\)/).slice(1).map(Number);

function gradient(name, source) {
  const fill = source.fill ?? source["fill-specializations"].find((entry) => !entry.appearance).value;
  const { start, stop } = fill.orientation;
  const [top, bottom] = fill["linear-gradient"].map((color) => {
    const [r, g, b] = color.replace(/^srgb:/, "").split(",").map((v) => Math.round(Number(v) * 255));
    return `rgb(${r},${g},${b})`;
  });
  return `<linearGradient id="${name}" x1="${start.x}" y1="${start.y}" x2="${stop.x}" y2="${stop.y}">
    <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
  </linearGradient>`;
}

const defs = `
<defs>
  ${shapes.bank}
  ${gradient("sky", icon)}
  ${layers.map((layer) => gradient(layer.name, layer)).join("\n")}
  <filter id="shadowBird" x="-20%" y="-40%" width="140%" height="180%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="22"/><feOffset dy="20" result="b"/>
    <feFlood flood-color="#07132c" flood-opacity="0.22"/><feComposite in2="b" operator="in"/>
  </filter>
  <filter id="shadowSymbol" x="-50%" y="-50%" width="200%" height="220%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dy="7" result="b"/>
    <feFlood flood-color="#11083a" flood-opacity="0.12"/><feComposite in2="b" operator="in"/>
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
  <filter id="frost" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur stdDeviation="46"/>
  </filter>
  <filter id="rim" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="8" result="soft"/>
    <feComponentTransfer in="soft" result="inset">
      <feFuncA type="linear" slope="8" intercept="-7.6"/>
    </feComponentTransfer>
    <feComposite in="SourceAlpha" in2="inset" operator="out" result="rim"/>
    <feGaussianBlur in="rim" stdDeviation="1.7" result="diffuse"/>
    <feFlood flood-color="white" flood-opacity=".42"/>
    <feComposite in2="diffuse" operator="in"/>
  </filter>
  <clipPath id="lens">${shapes.bird.replace('fill-rule', 'clip-rule')}</clipPath>
  <filter id="glow" filterUnits="userSpaceOnUse" x="${-MARGIN}" y="${-MARGIN}" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}">
    <feGaussianBlur in="SourceGraphic" stdDeviation="${GLOW.blur}" result="wide"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="${GLOW.blur / 3}" result="near"/>
    <feMerge><feMergeNode in="wide"/><feMergeNode in="wide"/><feMergeNode in="near"/></feMerge>
  </filter>
</defs>`;

const svg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${N + 2 * MARGIN}" height="${N + 2 * MARGIN}" viewBox="${-MARGIN} ${-MARGIN} ${N + 2 * MARGIN} ${N + 2 * MARGIN}">${defs}${content}</svg>`;

function glass(body, paint) {
  const bird = paint === "bird";
  return `<g filter="url(#${bird ? "shadowBird" : "shadowSymbol"})">${body}</g>
    ${bird ? `<g clip-path="url(#lens)"><g filter="url(#frost)">${backdrop}</g></g>` : ""}
    <g fill="url(#${paint})" opacity="${bird ? 0.64 : 0.88}">${body}</g>
    ${bird ? `<g filter="url(#rim)">${body}</g>` : ""}
    <g filter="url(#edge)">${body}</g>`;
}
const paints = { marksL: "bank", marksR: "bank", pointer: "index", bird: "bird" };
const pieceSvg = (p) => svg(glass(pieces[p], paints[p]));
const glowSvg = (p) => svg(`<g filter="url(#glow)" fill="${GLOW[p] ?? GLOW.marks}">${pieces[p]}</g>`);
const backdrop = `<rect width="${N}" height="${N}" fill="url(#sky)"/>
  <g fill="#ffedbd" transform="translate(0 -4)">${shapes.ground}</g>
  <g fill="url(#ground)" transform="translate(0 4)">${shapes.ground}</g>`;
const pitch = glass(shapes.pitch, "pitch");

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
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
const moving = [];
const field = await render(svg(backdrop + pitch), 1, false);
save("field.png", field.png);
rects.field = field.rect;
for (const p of PIECES) {
  const r = await render(pieceSvg(p), 1, true);
  moving.push(r);
  save(`${p}.png`, r.png);
  rects[p] = r.rect;
  const gl = await render(glowSvg(p), 0.5, true);
  save(`glow-${p}.png`, gl.png);
  glows[p] = gl.rect;
}

// All flat exports share the splash's final frame. Android draws the
// horizon full bleed and moves the instruments as one transparent layer.
// The 108 dp canvas exposes its central 72 dp at rest.
async function compose(layers, { round = false, scale = 1, size = N } = {}) {
  const png = await page.evaluate(
    async ({ layers, N, CORNER, round, scale, size }) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.translate(size / 2, size / 2);
      g.scale((size * scale) / N, (size * scale) / N);
      g.translate(-N / 2, -N / 2);
      if (round) {
        g.beginPath();
        g.roundRect(0, 0, N, N, CORNER * N);
        g.clip();
      }
      for (const { png, rect: [x, y, r, b] } of layers) {
        const img = new Image();
        img.src = "data:image/png;base64," + png;
        await img.decode();
        g.drawImage(img, x, y, r - x, b - y);
      }
      return c.toDataURL("image/png").split(",")[1];
    },
    { layers, N, CORNER, round, scale, size }
  );
  return Buffer.from(png, "base64");
}

const all = [field, ...moving];
writeFileSync(join(OUT, "../splash-icon.png"), await compose(all, { round: true }));
const pitchLayer = await render(svg(pitch), 1, true);
writeFileSync(join(OUT, "../adaptive-icon.png"), await compose([pitchLayer, ...moving], { scale: 72 / 108 }));

// Store full-bleed squares without an alpha channel.
function opaque(path, buffer) {
  const image = PNG.sync.read(buffer);
  writeFileSync(join(root, path), PNG.sync.write(image, { colorType: 2 }));
}
const background = await render(svg(backdrop), 1, false);
opaque("assets/images/adaptive-icon-background.png", Buffer.from(background.png, "base64"));
for (const [name, size] of [
  ["assets/images/icon.png", N],
  ["assets/images/favicon.png", 48],
  ["public/apple-touch-icon.png", 180],
  ["public/icon-192.png", 192],
  ["public/icon-512.png", 512],
]) {
  opaque(name, await compose(all, { size }));
}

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
  "// Made by scripts/icon/splash.mjs from assets/icon/AppIconHorizon.icon:",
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
