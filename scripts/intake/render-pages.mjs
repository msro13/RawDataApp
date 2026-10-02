// Renders selected PDF pages (charts, figures, scanned pages) to PNG so they
// can be looked at as images.
//
//   node scripts/intake/render-pages.mjs <file.pdf> --pages 3,5-7 [--dpi 150]
//        [--out .intake/<file>/img]
//
// Charts: start at 150 dpi; use 200 dpi plus intake:tile when the text is too
// small to read.
import { mkdirSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";

import {
  POPPLER_HINT,
  cli,
  fmtTokens,
  hasCommand,
  imageSize,
  parsePageList,
  pdfPageCount,
  requireCommand,
  run,
  slug,
  imageTokens,
} from "./lib.mjs";

export function renderPages(file, { pages, dpi = 150, out } = {}) {
  requireCommand("pdftoppm", POPPLER_HINT);
  const total = pdfPageCount(file);
  const outDir = out ?? join(".intake", slug(basename(file, extname(file))), "img");
  mkdirSync(outDir, { recursive: true });
  return parsePageList(pages).map((page) => {
    if (page < 1 || page > total) {
      throw new Error(`Page ${page} is outside 1–${total}`);
    }
    const prefix = join(outDir, `p${String(page).padStart(4, "0")}`);
    run("pdftoppm", [
      "-png",
      "-r",
      String(dpi),
      "-f",
      String(page),
      "-l",
      String(page),
      "-singlefile",
      file,
      prefix,
    ]);
    return { page, file: `${prefix}.png` };
  });
}

cli(import.meta.url, () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      pages: { type: "string" },
      dpi: { type: "string" },
      out: { type: "string" },
    },
  });
  if (positionals.length !== 1 || !values.pages) {
    throw new Error(
      "Usage: render-pages.mjs <file.pdf> --pages 3,5-7 [--dpi 150] [--out dir]"
    );
  }
  const images = renderPages(positionals[0], {
    pages: values.pages,
    dpi: values.dpi ? Number(values.dpi) : undefined,
    out: values.out,
  });
  const sized = hasCommand("identify") || hasCommand("magick");
  for (const img of images) {
    if (sized) {
      const { w, h } = imageSize(img.file);
      console.log(`${img.file}  ${w}×${h} px  ~${fmtTokens(imageTokens(w, h))} tokens to view`);
    } else {
      console.log(img.file);
    }
  }
});
