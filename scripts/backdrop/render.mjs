// Renders the picture behind Home (assets/images/home-backdrop.jpg) from
// the 3D windshield's still airport (still.ts): bundles still.ts with
// esbuild, opens it in Chromium (WebGL 2: headless Chromium's WebGPU is
// SwiftShader's, which cannot draw on a canvas) and keeps the middle of the
// wide canvas as a JPEG.
//
//   NODE_PATH=$(npm root -g) node scripts/backdrop/render.mjs [out.jpg]
//
// Playwright and its Chromium are not the app's dependencies: the cloud
// sessions have them installed globally (hence NODE_PATH).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const out = resolve(process.argv[2] ?? join(root, "assets/images/home-backdrop.jpg"));
const dir = mkdtempSync(join(tmpdir(), "backdrop-"));

// `three` as the app's web bundle has it: the WebGPU build (metro.config.js),
// so the airport's materials and the renderer share one three.js.
const threeWebgpu = require.resolve("three/webgpu", { paths: [root] });
await build({
  entryPoints: [join(here, "still.ts")],
  bundle: true,
  format: "iife",
  outfile: join(dir, "still.js"),
  tsconfig: join(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
  plugins: [
    {
      name: "three-webgpu",
      setup(b) {
        b.onResolve({ filter: /^three$/ }, () => ({ path: threeWebgpu }));
      },
    },
  ],
});
writeFileSync(join(dir, "index.html"), '<!doctype html><html><body style="margin:0;background:#000"><script src="still.js"></script></body></html>');

const FRAME = JSON.parse(readFileSync(join(here, "frame.json"), "utf8"));
const wide = Math.round(FRAME.width * FRAME.lens);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: wide, height: FRAME.height }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("page:", e.message));
  await page.goto(pathToFileURL(join(dir, "index.html")).href);
  await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 300_000 });
  const error = await page.evaluate(() => window.__error);
  if (error) throw new Error(error);
  await page.screenshot({
    path: out,
    type: "jpeg",
    quality: 82,
    clip: { x: Math.round((wide - FRAME.width) / 2), y: 0, width: FRAME.width, height: FRAME.height },
  });
  console.log(`wrote ${out}`);
} finally {
  await browser.close();
}
