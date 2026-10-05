// Builds a guide's PDF from its Markdown chapters (files sorted by name).
//
//   npm i --no-save marked@14 playwright    (or set NODE_PATH to where they are)
//   node docs/guide/build.mjs docs/guide/a320-fo-session docs/guide/a320-fo-session.pdf
//
// An optional guide.json in the chapters directory sets the document title
// and the footer text: { "title": "...", "footer": "..." }.
//
// The chapters are document-derived: build and commit only while the
// repository is private (CLAUDE.md).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { marked } = require("marked");
const { chromium } = require("playwright");

const [srcDir, outPdf] = process.argv.slice(2);
if (!srcDir || !outPdf) {
  console.error("usage: node docs/guide/build.mjs <chapters dir> <out.pdf>");
  process.exit(1);
}

const meta = {
  title: "A320 refresher: EGKK to EGSS",
  footer: "A320 refresher · EGKK → EGSS · First officer's guide · training use only",
  ...(existsSync(join(srcDir, "guide.json")) ? JSON.parse(readFileSync(join(srcDir, "guide.json"), "utf8")) : {}),
};

const chapters = readdirSync(srcDir)
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((f, i) => {
    const body = marked.parse(readFileSync(join(srcDir, f), "utf8"), { gfm: true });
    // Each chapter file after the first starts on a new page.
    return i === 0 ? body : `<section class="chapter">${body}</section>`;
  });

const css = `
@page { size: A4; margin: 15mm 13mm 16mm 13mm; }
* { box-sizing: border-box; }
body { font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif; font-size: 9.6pt; line-height: 1.38; color: #14181f; margin: 0; }
h1 { font-size: 17pt; color: #12355b; border-bottom: 2px solid #12355b; padding-bottom: 3px; margin: 0 0 8px; }
h2 { font-size: 12.5pt; color: #12355b; margin: 14px 0 6px; break-after: avoid; }
h3 { font-size: 10.5pt; color: #1f4e79; margin: 10px 0 4px; break-after: avoid; }
p { margin: 4px 0 6px; }
ul, ol { margin: 4px 0 8px; padding-left: 18px; }
li { margin: 2px 0; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.4pt; background: #eef1f5; padding: 0 3px; border-radius: 3px; }
strong { color: #0b2340; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 8.4pt; line-height: 1.3; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th { background: #e3eaf3; color: #12355b; text-align: left; font-weight: 700; }
th, td { border: 1px solid #c4cfdd; padding: 3px 5px; vertical-align: top; }
td:last-child, th:last-child { font-size: 7.4pt; color: #4a5568; min-width: 19mm; }
.chapter, .newpage { break-before: page; }
.box { border-left: 4px solid; border-radius: 4px; padding: 6px 10px 4px; margin: 8px 0 12px; break-inside: avoid; }
.box table { background: #fff; }
.box p { margin: 2px 0 6px; }
.checklist { border-color: #c0504d; background: #fbf1f0; }
.checklist td:last-child { font-size: 8.4pt; color: #14181f; font-weight: 700; min-width: 0; }
.checklist th:empty, .checklist thead:has(th:empty) { display: none; }
.callouts { border-color: #2e75b6; background: #eef5fb; }
.callouts td:last-child { font-size: 8.4pt; color: #14181f; min-width: 0; }
.technique { border-color: #548235; background: #f1f7ec; }
.technique td:last-child { font-size: 8.4pt; color: #14181f; min-width: 0; }
.cover { min-height: 230mm; display: flex; flex-direction: column; justify-content: center; break-after: page; }
.cover h1 { font-size: 28pt; border: none; line-height: 1.15; }
.cover .subtitle { font-size: 15pt; color: #1f4e79; font-weight: 700; margin: 6px 0 22px; }
.cover .cover-note { font-size: 11pt; max-width: 150mm; }
.cover .cover-warning { font-size: 10pt; color: #8a1c1c; border: 1px solid #d9a3a3; background: #fbf1f0; padding: 8px 10px; border-radius: 4px; max-width: 150mm; }
.cards { column-count: 2; column-gap: 8mm; }
.card { break-inside: avoid; display: inline-block; width: 100%; margin-top: 0; }
.end-note { margin-top: 16px; font-size: 8.6pt; color: #4a5568; border-top: 1px solid #c4cfdd; padding-top: 6px; }
`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${meta.title}</title><style>${css}</style></head><body>${chapters.join("\n")}</body></html>`;
const htmlPath = resolve(outPdf.replace(/\.pdf$/, ".html"));
writeFileSync(htmlPath, html);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const page = await browser.newPage();
await page.goto(`file://${htmlPath}`, { waitUntil: "load" });
const footer = `<div style="font-family: 'Liberation Sans', Arial, sans-serif; font-size: 7pt; color: #6b7280; width: 100%; padding: 0 13mm; display: flex; justify-content: space-between;"><span>${meta.footer}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
await page.pdf({
  path: resolve(outPdf),
  format: "A4",
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: "<div></div>",
  footerTemplate: footer,
  margin: { top: "15mm", bottom: "16mm", left: "13mm", right: "13mm" },
});
await browser.close();
console.log(`wrote ${outPdf} (${chapters.length} chapters)`);
