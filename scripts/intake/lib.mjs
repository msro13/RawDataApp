// Shared helpers for the document intake scripts. Plain Node (no npm
// dependencies); the heavy lifting is done by poppler and ImageMagick.
import { execFileSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const POPPLER_HINT =
  "Install poppler: macOS `brew install poppler`, Debian/Ubuntu `sudo apt-get install poppler-utils`.";
export const MAGICK_HINT =
  "Install ImageMagick: macOS `brew install imagemagick`, Debian/Ubuntu `sudo apt-get install imagemagick`.";

export function hasCommand(cmd) {
  return spawnSync("sh", ["-c", `command -v ${cmd}`]).status === 0;
}

export function requireCommand(cmd, hint) {
  if (!hasCommand(cmd)) throw new Error(`${cmd} not found. ${hint}`);
}

// Runs a command and returns its stdout. Whole manuals go through stdout, so
// the buffer is large.
export function run(cmd, args) {
  return execFileSync(cmd, args, {
    encoding: "utf8",
    maxBuffer: 1 << 30,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// ImageMagick 7 ships `magick`; version 6 only has `convert` / `identify`.
export function magick() {
  if (hasCommand("magick")) {
    return { convert: ["magick"], identify: ["magick", "identify"] };
  }
  requireCommand("convert", MAGICK_HINT);
  return { convert: ["convert"], identify: ["identify"] };
}

export function imageSize(file) {
  const im = magick();
  const [w, h] = run(im.identify[0], [
    ...im.identify.slice(1),
    "-format",
    "%w %h",
    `${file}[0]`,
  ])
    .trim()
    .split(/\s+/)
    .map(Number);
  return { w, h };
}

export function pdfPageCount(file) {
  requireCommand("pdfinfo", POPPLER_HINT);
  const m = run("pdfinfo", [file]).match(/^Pages:\s+(\d+)/m);
  if (!m) throw new Error(`pdfinfo could not read the page count of ${file}`);
  return Number(m[1]);
}

export const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Text costs roughly one token per four characters.
export const approxTokens = (chars) => Math.round(chars / 4);

// Larger images are downscaled before the model sees them: Opus 5.5 and
// Sonnet 5.5 keep up to 2576 px on the long edge and 3.75 MP; Haiku 4.5 up to
// 1568 px and about 1.15 MP. Cost is about one token per 28×28 px patch.
export const VISION = {
  hires: { edge: 2576, pixels: 3.75e6, tile: 1900 },
  haiku: { edge: 1568, pixels: 1.15e6, tile: 1060 },
};

export function imageTokens(w, h, limits = VISION.hires) {
  const s = Math.min(1, limits.edge / Math.max(w, h), Math.sqrt(limits.pixels / (w * h)));
  return Math.ceil((w * s * h * s) / 784);
}

export const fmtTokens = (n) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n);

// "3,5-7" → [3, 5, 6, 7]
export function parsePageList(spec) {
  const pages = [];
  for (const part of spec.split(",").map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new Error(`Bad page list "${spec}" (use e.g. 3,5-7)`);
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let p = Math.min(a, b); p <= Math.max(a, b); p++) pages.push(p);
  }
  return pages;
}

// True when the module is the script node was started with, so the CLI
// scripts can also be imported by the tests.
export function isMain(metaUrl) {
  return Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === metaUrl;
}

export function cli(metaUrl, main) {
  if (!isMain(metaUrl)) return;
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
