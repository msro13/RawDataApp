// Home's picture of each livery (components/aircraft/stills.ts), the first
// frame of its own 3D view (components/home/AircraftCanvas.tsx) on nothing.
//
//   NODE_PATH=$(npm root -g) node scripts/aircraft/stills.mjs [out dir] vueling iberia
//
// Needs ImageMagick's `convert` for the WebP files.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const out = resolve(args.length && /[/.]/.test(args[0]) ? args.shift() : join(root, "assets/images"));
mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), "stills-"));
const [W, H] = [1440, 732];

const threeWebgpu = require.resolve("three/webgpu", { paths: [root] });
await build({
  stdin: {
    resolveDir: root,
    loader: "tsx",
    contents: `
      import React from "react";
      import { createRoot } from "react-dom/client";
      import AircraftCanvas from "@/components/home/AircraftCanvas";
      window.requestAnimationFrame = () => 0; // it stays as it first stands
      createRoot(document.getElementById("root")!).render(
        <AircraftCanvas livery={location.hash.slice(1) as never} onFrame={async (l) => { (window as any).__drawn = l ?? "failed"; }} />);`,
  },
  bundle: true,
  format: "iife",
  jsx: "automatic",
  outfile: join(dir, "still.js"),
  tsconfig: join(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
  plugins: [{ name: "three-webgpu", setup: (b) => void b.onResolve({ filter: /^three$/ }, () => ({ path: threeWebgpu })) }],
});
writeFileSync(join(dir, "index.html"), '<!doctype html><html><body style="margin:0;background:transparent"><div id="root"></div><script src="still.js"></script></body></html>');

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  await Promise.all(args.map(async (livery) => {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => console.error("page:", e.message));
    await page.goto(`${pathToFileURL(join(dir, "index.html")).href}#${livery}`);
    await page.waitForFunction(() => window.__drawn, null, { timeout: 60_000 });
    const png = join(dir, `${livery}.png`);
    await page.screenshot({ path: png, omitBackground: true });
    const file = join(out, `home-${livery}.webp`);
    execFileSync("convert", [png, "-quality", "88", file]);
    console.log(await page.evaluate(() => window.__drawn), file);
  }));
} finally {
  await browser.close();
}
