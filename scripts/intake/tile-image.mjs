// Cuts a large image (cockpit poster, dense chart) into overlapping tiles small
// enough to be viewed at full resolution, plus a downscaled overview.
//
//   node scripts/intake/tile-image.mjs <image> [--tile 1900] [--overlap 150]
//        [--out .intake/tiles/<image>]
//
// The default tile suits Sonnet 5.5 / Opus 5.5; use --tile 1060 when Haiku 4.5
// will look at the tiles. tiles.json gives each tile's offset: a point at
// (x, y) inside a tile is at (tile.x + x, tile.y + y) on the original image.
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";

import { VISION, cli, fmtTokens, imageSize, imageTokens, magick, run, slug } from "./lib.mjs";

// Start offsets along one axis: tiles of `tile` px overlapping by at least
// `overlap` px, the last one flush with the edge.
export function axisStarts(length, tile, overlap) {
  if (length <= tile) return [0];
  const step = tile - overlap;
  const n = Math.ceil((length - overlap) / step);
  const starts = [];
  for (let i = 0; i < n; i++) starts.push(Math.min(i * step, length - tile));
  return [...new Set(starts)];
}

export function planTiles(width, height, tile = VISION.hires.tile, overlap = 150) {
  if (overlap >= tile) throw new Error("overlap must be smaller than tile");
  const xs = axisStarts(width, tile, overlap);
  const ys = axisStarts(height, tile, overlap);
  return ys.flatMap((y, r) =>
    xs.map((x, c) => ({
      row: r + 1,
      col: c + 1,
      x,
      y,
      w: Math.min(tile, width),
      h: Math.min(tile, height),
    }))
  );
}

export function tileImage(file, { tile = VISION.hires.tile, overlap = 150, out } = {}) {
  const im = magick();
  const outDir = out ?? join(".intake", "tiles", slug(basename(file, extname(file))));
  mkdirSync(outDir, { recursive: true });
  const { w, h } = imageSize(file);

  const overviewFile = join(outDir, "overview.png");
  run(im.convert[0], [...im.convert.slice(1), `${file}[0]`, "-resize", `${tile}x${tile}>`, overviewFile]);
  const ov = imageSize(overviewFile);

  const tiles = planTiles(w, h, tile, overlap).map((t) => {
    const name = `r${t.row}c${t.col}.png`;
    run(im.convert[0], [
      ...im.convert.slice(1),
      `${file}[0]`,
      "-crop",
      `${t.w}x${t.h}+${t.x}+${t.y}`,
      "+repage",
      join(outDir, name),
    ]);
    return { file: name, ...t };
  });

  const manifest = {
    source: file,
    width: w,
    height: h,
    tile,
    overlap,
    overview: { file: "overview.png", width: ov.w, height: ov.h, scale: ov.w / w },
    tiles,
  };
  writeFileSync(join(outDir, "tiles.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return { outDir, manifest };
}

cli(import.meta.url, () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      tile: { type: "string" },
      overlap: { type: "string" },
      out: { type: "string" },
    },
  });
  if (positionals.length !== 1) {
    throw new Error("Usage: tile-image.mjs <image> [--tile 1900] [--overlap 150] [--out dir]");
  }
  const { outDir, manifest } = tileImage(positionals[0], {
    tile: values.tile ? Number(values.tile) : undefined,
    overlap: values.overlap ? Number(values.overlap) : undefined,
    out: values.out,
  });
  const rows = Math.max(...manifest.tiles.map((t) => t.row));
  const cols = Math.max(...manifest.tiles.map((t) => t.col));
  const perTile = imageTokens(manifest.tiles[0].w, manifest.tiles[0].h);
  console.log(
    `${manifest.source} ${manifest.width}×${manifest.height} → ${rows}×${cols} tiles + overview in ${outDir} (~${fmtTokens(perTile)} tokens per tile, ~${fmtTokens(imageTokens(manifest.overview.width, manifest.overview.height))} for the overview)`
  );
});
