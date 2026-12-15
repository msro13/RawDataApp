// Draws the web windshield's views along the final (shots.ts) to JPEGs,
// logging the triangles and draw calls of each: bundles shots.ts with
// esbuild, opens it in Chromium on WebGL 2 (headless Chromium's WebGPU is
// SwiftShader's, which cannot draw on a canvas).
//
//   NODE_PATH=$(npm root -g) node scripts/scenery/preview.mjs [out dir] [shot,shot]
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const out = resolve(process.argv[2] ?? join(root, ".sim-out/scenery"));
const only = process.argv[3]?.split(",");
mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), "scenery-"));

const threeWebgpu = require.resolve("three/webgpu", { paths: [root] });
await build({
  entryPoints: [join(here, "shots.ts")],
  bundle: true,
  format: "iife",
  outfile: join(dir, "shots.js"),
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
writeFileSync(join(dir, "index.html"), '<!doctype html><html><body style="margin:0;background:#000"><script src="shots.js"></script></body></html>');

const [W, H] = [1600, 660];
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (e) => console.error("page:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  await page.goto(`${pathToFileURL(join(dir, "index.html")).href}?w=${W}&h=${H}`);
  await page.waitForFunction(() => window.__done || window.__error, null, {
    timeout: 300_000,
  });
  const error = await page.evaluate(() => window.__error);
  if (error) throw new Error(error);
  const names =
    only ??
    (await page.evaluate(() => [
      "final-2nm",
      "final-1nm",
      "final-500ft",
      "final-300ft",
      "final-200ft",
      "final-100ft",
      "short-final-left",
      "short-final-right",
      "overhead",
    ]));
  for (const name of names) {
    const stats = await page.evaluate((n) => window.__draw(n), name);
    await page.screenshot({
      path: join(out, `${name}.jpg`),
      type: "jpeg",
      quality: 85,
    });
    console.log(`${name}: ${stats.triangles} triangles, ${stats.calls} draw calls`);
  }
} finally {
  await browser.close();
}
