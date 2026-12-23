// Draws the 3D cockpit's rudder knob (components/flightgame/controls/
// RudderKnob.tsx), after the picture the user sent on 23 Dec 2026: a round
// cream knob lit from the left, and its grip, a long hexagon with a pointer
// slot, on a canvas of its own as it turns while the light stays.
//
//   NODE_PATH=$(npm root -g) node scripts/knob/render.mjs
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = resolve(dirname(fileURLToPath(import.meta.url)), "../../assets/pedestal");

// 264 units across, the knob's axis in the middle: the grip turns about it.
const SIZE = 264;
const SCALE = 1.25; // 330 px: 3 px a point at 110 pt, twice the size it is drawn
const HEX = "M108 2 H156 Q166 4 170 16 L194 118 Q197 132 194 146 L170 248 Q166 260 156 262 H108 Q98 260 94 248 L70 146 Q67 132 70 118 L94 16 Q98 4 108 2 Z";

const disc = `
  <defs>
    <linearGradient id="d" x1="0" y1="0.4" x2="1" y2="0.6">
      <stop offset="0" stop-color="#ebebe1"/><stop offset="0.3" stop-color="#d3d4ca"/>
      <stop offset="0.62" stop-color="#a9aba2"/><stop offset="1" stop-color="#7f8179"/>
    </linearGradient>
  </defs>
  <circle cx="132" cy="132" r="125" fill="url(#d)" stroke="#6d6f68" stroke-opacity="0.55" stroke-width="2"/>`;
const grip = `
  <defs>
    <linearGradient id="g" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#e2e3d9"/><stop offset="1" stop-color="#b0b2a8"/>
    </linearGradient>
    <linearGradient id="e" x1="0" y1="0" x2="1" y2="0.7">
      <stop offset="0" stop-color="#fbfbf8"/><stop offset="0.45" stop-color="#a3a59d"/><stop offset="1" stop-color="#666860"/>
    </linearGradient>
    <linearGradient id="s" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#6b6d67"/><stop offset="1" stop-color="#3f413d"/>
    </linearGradient>
  </defs>
  <path d="${HEX}" fill="url(#g)" stroke="url(#e)" stroke-width="4"/>
  <rect x="121" y="10" width="22" height="126" fill="#f1f1e8"/>
  <rect x="121" y="10" width="19" height="123" fill="url(#s)"/>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: SCALE });
  for (const [name, svg] of Object.entries({ rudder_knob: disc, rudder_grip: grip })) {
    await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${svg}</svg>`);
    await page.screenshot({ path: resolve(out, `${name}.png`), omitBackground: true });
  }
} finally {
  await browser.close();
}
