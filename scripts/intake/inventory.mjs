// Lists the source files (PDFs and images) under a folder with their size,
// page count or pixel size, whether the PDF has a text layer, and its first
// lines, so documents can be identified without a model reading them.
//
//   node scripts/intake/inventory.mjs <dir> [--out .intake/inventory.md]
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { parseArgs } from "node:util";

import {
  POPPLER_HINT,
  cli,
  imageSize,
  pdfPageCount,
  requireCommand,
  run,
} from "./lib.mjs";

const PDF = new Set([".pdf"]);
const IMAGE = new Set([".png", ".jpg", ".jpeg", ".tif", ".tiff", ".webp"]);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith("."))
    .flatMap((e) => {
      const path = join(dir, e.name);
      return e.isDirectory() ? walk(path) : [path];
    })
    .sort();
}

function describePdf(file) {
  const pages = pdfPageCount(file);
  const sample = run("pdftotext", [
    "-layout",
    "-f",
    "1",
    "-l",
    String(Math.min(3, pages)),
    file,
    "-",
  ]);
  const lines = sample
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const first = lines.slice(0, 3).join(" · ");
  return {
    type: "pdf",
    extent: `${pages} pages`,
    text: sample.replace(/\s/g, "").length > 50 ? "yes" : "no (scan: needs page images)",
    first: first.length > 120 ? `${first.slice(0, 119)}…` : first,
  };
}

export function inventory(dir) {
  requireCommand("pdftotext", POPPLER_HINT);
  return walk(dir)
    .filter((f) => PDF.has(extname(f).toLowerCase()) || IMAGE.has(extname(f).toLowerCase()))
    .map((file) => {
      const sizeMb = statSync(file).size / 1e6;
      const info = PDF.has(extname(file).toLowerCase())
        ? describePdf(file)
        : (() => {
            const { w, h } = imageSize(file);
            return { type: "image", extent: `${w}×${h} px`, text: "", first: "" };
          })();
      return { file: relative(dir, file), sizeMb, ...info };
    });
}

cli(import.meta.url, () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { out: { type: "string", default: ".intake/inventory.md" } },
  });
  if (positionals.length !== 1) {
    throw new Error("Usage: inventory.mjs <dir> [--out .intake/inventory.md]");
  }
  const rows = inventory(positionals[0]);
  const cell = (s) => String(s).replace(/\|/g, "\\|");
  const md = [
    `# Source inventory: ${positionals[0]}`,
    "",
    "| File | Type | Size | Pages / pixels | Text layer | First lines |",
    "|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${cell(r.file)} | ${r.type} | ${r.sizeMb.toFixed(1)} MB | ${r.extent} | ${r.text} | ${cell(r.first)} |`
    ),
    "",
  ].join("\n");
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, md);
  console.log(md);
});
