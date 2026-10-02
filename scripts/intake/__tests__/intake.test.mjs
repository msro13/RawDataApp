// Tests for the document intake scripts. Run with: npm run test:intake
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { hasCommand, run } from "../lib.mjs";
import { inventory } from "../inventory.mjs";
import { renderPages } from "../render-pages.mjs";
import { detectSections, splitPdf } from "../split-pdf.mjs";
import { axisStarts, planTiles, tileImage } from "../tile-image.mjs";
import { makePdf, manualPage } from "./fixtures.mjs";

const poppler = hasCommand("pdftotext") && hasCommand("pdftoppm");
const imagemagick = hasCommand("magick") || hasCommand("convert");

function fcomFixture() {
  const dir = mkdtempSync(join(tmpdir(), "intake-"));
  const file = join(dir, "fcom.pdf");
  writeFileSync(
    file,
    makePdf([
      manualPage("STANDARD OPERATING PROCEDURES - TAXI", ["Refer to PRO-NOR-SOP-12 for the takeoff."], "PRO-NOR-SOP-10 P 1/2"),
      manualPage("STANDARD OPERATING PROCEDURES - TAXI", ["PARKING BRAKE ........ OFF"], "PRO-NOR-SOP-10 P 2/2"),
      manualPage("STANDARD OPERATING PROCEDURES - BEFORE TAKEOFF", ["Line-up checklist."], "PRO-NOR-SOP-11 P 1/1"),
      manualPage("STANDARD OPERATING PROCEDURES - TAKEOFF", ["THRUST LEVERS ........ FLX or TOGA"], "PRO-NOR-SOP-12 P 1/2"),
      ["INTENTIONALLY LEFT BLANK"],
      manualPage("STANDARD OPERATING PROCEDURES - TAKEOFF", ["See DSC-22_30-10 for the modes."], "PRO-NOR-SOP-12 P 2/2"),
    ])
  );
  return { dir, file };
}

describe("detectSections", () => {
  it("falls back to page chunks when no identifier is printed", () => {
    const pages = Array.from({ length: 12 }, (_, i) => `Operations manual\nChapter text ${i + 1}`);
    const s = detectSections(pages, { chunk: 5 });
    assert.deepEqual(
      s.map((x) => [x.code, x.firstPage, x.lastPage]),
      [
        ["p1-5", 1, 5],
        ["p6-10", 6, 10],
        ["p11-12", 11, 12],
      ]
    );
  });

  it("numbers pages from the first page of the requested range", () => {
    const s = detectSections(["x\nPRO-NOR-SOP-05 P 1/1"], { firstPage: 40 });
    assert.equal(s[0].firstPage, 40);
    assert.equal(s[0].code, "PRO-NOR-SOP-05");
  });
});

describe("splitPdf", { skip: !poppler && "poppler not installed" }, () => {
  it("splits by the printed identifier and ignores cross references", () => {
    const { dir, file } = fcomFixture();
    const { index, outDir } = splitPdf(file, { doc: "fcom", out: join(dir, "out") });
    assert.deepEqual(
      index.sections.map((s) => [s.code, s.firstPage, s.lastPage]),
      [
        ["PRO-NOR-SOP-10", 1, 2],
        ["PRO-NOR-SOP-11", 3, 3],
        ["PRO-NOR-SOP-12", 4, 6], // the blank page 5 stays in its section
      ]
    );
    assert.equal(index.sections[0].title, "STANDARD OPERATING PROCEDURES - TAXI");
    assert.equal(index.sections[2].title, "STANDARD OPERATING PROCEDURES - TAKEOFF");

    const takeoff = readFileSync(join(outDir, index.sections[2].file), "utf8");
    assert.match(takeoff, /=== p\.5 \| PRO-NOR-SOP-12 ===\n.*INTENTIONALLY LEFT BLANK/);
    assert.match(readFileSync(join(outDir, "index.md"), "utf8"), /\| 3 \| PRO-NOR-SOP-12 \|/);
    assert.ok(existsSync(join(outDir, "full.txt")));
  });

  it("splits only the requested page range", () => {
    const { dir, file } = fcomFixture();
    const { index } = splitPdf(file, { doc: "fcom", out: join(dir, "out"), first: 3, last: 4 });
    assert.deepEqual(
      index.sections.map((s) => [s.code, s.firstPage, s.lastPage]),
      [
        ["PRO-NOR-SOP-11", 3, 3],
        ["PRO-NOR-SOP-12", 4, 4],
      ]
    );
  });

  it("inventory reports pages and the text layer", () => {
    const { dir } = fcomFixture();
    const [row] = inventory(dir);
    assert.equal(row.file, "fcom.pdf");
    assert.equal(row.extent, "6 pages");
    assert.equal(row.text, "yes");
    assert.match(row.first, /A320 FLIGHT CREW OPERATING MANUAL/);
  });

  it("renders a page to PNG", () => {
    const { dir, file } = fcomFixture();
    const [img] = renderPages(file, { pages: "3", dpi: 50, out: join(dir, "img") });
    assert.equal(img.page, 3);
    assert.ok(existsSync(img.file));
  });
});

describe("tiles", () => {
  it("cover the image edge to edge with at least the requested overlap", () => {
    for (const [len, tile, overlap] of [
      [5000, 1500, 150],
      [1500, 1500, 150],
      [1501, 1500, 150],
      [800, 1500, 150],
    ]) {
      const starts = axisStarts(len, tile, overlap);
      const size = Math.min(tile, len);
      assert.equal(starts[0], 0);
      assert.equal(starts[starts.length - 1] + size, len, `ends flush (${len})`);
      for (let i = 1; i < starts.length; i++) {
        assert.ok(starts[i - 1] + size - starts[i] >= overlap, `overlap (${len})`);
      }
    }
    assert.equal(planTiles(5000, 3000, 1500, 150).length, 4 * 3);
    assert.equal(planTiles(5000, 3000).length, 3 * 2); // default Sonnet/Opus tile, 1900 px
  });

  it("writes tiles, an overview and their offsets", { skip: !imagemagick && "ImageMagick not installed" }, () => {
    const dir = mkdtempSync(join(tmpdir(), "intake-"));
    const poster = join(dir, "poster.png");
    const convert = hasCommand("magick") ? ["magick"] : ["convert"];
    run(convert[0], [...convert.slice(1), "-size", "3200x2000", "xc:gray", poster]);
    const { outDir, manifest } = tileImage(poster, { tile: 1500, overlap: 150, out: join(dir, "tiles") });
    assert.equal(manifest.width, 3200);
    assert.equal(manifest.tiles.length, 3 * 2);
    assert.deepEqual(
      readdirSync(outDir).sort(),
      ["overview.png", "r1c1.png", "r1c2.png", "r1c3.png", "r2c1.png", "r2c2.png", "r2c3.png", "tiles.json"]
    );
    assert.equal(manifest.overview.width, 1500);
  });
});
