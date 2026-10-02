// Splits a PDF manual into one text file per section, plus an index, without
// any model reading it. Sections are found from the identifier printed in the
// page header or footer (Airbus style: "PRO-NOR-SOP-12 P 3/8"); cross
// references in the body text are ignored.
//
//   node scripts/intake/split-pdf.mjs <file.pdf> [--doc fcom] [--out .intake]
//        [--first N] [--last N] [--code-regex RE] [--chunk 10]
//
// Writes <out>/<doc>/index.md (read this first), index.json, full.txt and
// sections/NNN_<code>.txt. Every page starts with "=== p.<pdf page> | <code> ===".
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";

import {
  POPPLER_HINT,
  approxTokens,
  cli,
  fmtTokens,
  pdfPageCount,
  requireCommand,
  run,
  slug,
} from "./lib.mjs";

// Group 1 must be the identifier. Covers FCOM (PRO, DSC, LIM, PER…), FCTM
// (NO, AO, OP, SI, PR…) and QRH style codes; override with --code-regex.
export const DEFAULT_CODE_RE = String.raw`\b((?:PRO|DSC|LIM|PER|GEN|AS|OEB|FCB|TDU|NO|AO|OP|SI|PR|NOR|ABN|EMER)-[A-Z0-9]+(?:[-_][A-Z0-9]+)*)`;
const PAGE_OF = String.raw`\s+P\s*\d+\s*/\s*\d+`;
const ZONE_LINES = 6;

const norm = (line) => line.replace(/\s+/g, " ").trim();

// pages: text of each page. Returns one entry per section, in page order.
export function detectSections(
  pages,
  { codeRe = DEFAULT_CODE_RE, chunk = 10, firstPage = 1 } = {}
) {
  const strong = new RegExp(codeRe + PAGE_OF);
  const weak = new RegExp(codeRe);
  const zones = pages.map((text) => {
    const lines = text.split("\n").map(norm).filter(Boolean);
    return {
      top: lines.slice(0, ZONE_LINES),
      bottom: lines.slice(-ZONE_LINES),
    };
  });

  // Lines repeated on most pages (manual and chapter titles) are not
  // section titles.
  const seen = new Map();
  for (const z of zones) {
    for (const l of new Set([...z.top, ...z.bottom])) {
      seen.set(l, (seen.get(l) ?? 0) + 1);
    }
  }
  const minRepeat = Math.max(3, Math.ceil(0.6 * pages.length));
  const repeated = new Set(
    [...seen].filter(([, n]) => n >= minRepeat).map(([l]) => l)
  );

  const codeOf = (z) => {
    // "CODE P n/m" anywhere in the header/footer zone identifies the page.
    for (const l of [...z.bottom, ...z.top]) {
      const m = l.match(strong);
      if (m) return m[1];
    }
    // Otherwise a code standing at the start or end of a zone line.
    for (const l of [...z.top, ...z.bottom]) {
      const m = l.match(weak);
      if (m && (m.index <= 2 || m.index + m[0].length >= l.length - 2)) {
        return m[1];
      }
    }
    return null;
  };

  const titleOf = (z, code) => {
    for (const l of z.top) {
      if (repeated.has(l) || l.includes(code) || /^\W*$/.test(l)) continue;
      return l.length > 100 ? `${l.slice(0, 99)}…` : l;
    }
    return "";
  };

  const sections = [];
  let current = null;
  pages.forEach((text, i) => {
    const page = firstPage + i;
    let code = codeOf(zones[i]);
    if (!code && current && !current.chunked) code = current.code;
    if (!code) {
      // No identifier yet: group pages in fixed chunks.
      const start = firstPage + Math.floor(i / chunk) * chunk;
      const end = Math.min(start + chunk - 1, firstPage + pages.length - 1);
      code = `p${start}-${end}`;
    }
    if (!current || current.code !== code) {
      current = {
        code,
        title: titleOf(zones[i], code),
        firstPage: page,
        lastPage: page,
        chars: 0,
        chunked: /^p\d+-\d+$/.test(code),
        pages: [],
      };
      sections.push(current);
    }
    current.lastPage = page;
    current.chars += text.length;
    current.pages.push({ page, text });
  });
  return sections;
}

const marker = (page, code) => `=== p.${page} | ${code} ===`;

export function splitPdf(file, opts = {}) {
  requireCommand("pdftotext", POPPLER_HINT);
  const doc = opts.doc ?? slug(basename(file, extname(file)));
  const outDir = join(opts.out ?? ".intake", doc);
  const total = pdfPageCount(file);
  const first = opts.first ?? 1;
  const last = Math.min(opts.last ?? total, total);

  // pdftotext separates pages with a form feed.
  const text = run("pdftotext", [
    "-layout",
    "-f",
    String(first),
    "-l",
    String(last),
    file,
    "-",
  ]);
  const pages = text.split("\f").slice(0, last - first + 1);

  const sections = detectSections(pages, {
    codeRe: opts.codeRe,
    chunk: opts.chunk,
    firstPage: first,
  });

  rmSync(join(outDir, "sections"), { recursive: true, force: true });
  mkdirSync(join(outDir, "sections"), { recursive: true });

  const pad = String(sections.length).length < 3 ? 3 : String(sections.length).length;
  const rows = sections.map((s, i) => {
    const name = `${String(i + 1).padStart(pad, "0")}_${s.code.replace(/[^A-Za-z0-9._-]+/g, "_")}.txt`;
    const body = s.pages.map((p) => `${marker(p.page, s.code)}\n${p.text}`).join("\n");
    writeFileSync(join(outDir, "sections", name), body);
    return {
      n: i + 1,
      code: s.code,
      title: s.title,
      firstPage: s.firstPage,
      lastPage: s.lastPage,
      pages: s.lastPage - s.firstPage + 1,
      chars: s.chars,
      approxTokens: approxTokens(s.chars),
      file: `sections/${name}`,
    };
  });

  writeFileSync(
    join(outDir, "full.txt"),
    sections
      .flatMap((s) => s.pages.map((p) => `${marker(p.page, s.code)}\n${p.text}`))
      .join("\n")
  );

  const totalTokens = rows.reduce((sum, r) => sum + r.approxTokens, 0);
  const index = {
    doc,
    source: file,
    pdfPages: total,
    range: [first, last],
    sections: rows,
    approxTokens: totalTokens,
  };
  writeFileSync(join(outDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`);

  const cell = (s) => s.replace(/\|/g, "\\|");
  const md = [
    `# ${doc}: section index`,
    "",
    `Source: ${file} · PDF pages ${first}–${last} of ${total} · ${rows.length} sections · ~${fmtTokens(totalTokens)} tokens of text.`,
    "Read this index first and open only the section files a task needs.",
    "",
    "| # | Section | Title | PDF pages | ~tokens | File |",
    "|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.n} | ${cell(r.code)} | ${cell(r.title)} | ${r.firstPage === r.lastPage ? r.firstPage : `${r.firstPage}–${r.lastPage}`} | ${fmtTokens(r.approxTokens)} | ${r.file} |`
    ),
    "",
  ].join("\n");
  writeFileSync(join(outDir, "index.md"), md);

  return { doc, outDir, index };
}

cli(import.meta.url, () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      doc: { type: "string" },
      out: { type: "string" },
      first: { type: "string" },
      last: { type: "string" },
      "code-regex": { type: "string" },
      chunk: { type: "string" },
    },
  });
  if (positionals.length !== 1) {
    throw new Error(
      "Usage: split-pdf.mjs <file.pdf> [--doc id] [--out .intake] [--first N] [--last N] [--code-regex RE] [--chunk 10]"
    );
  }
  const { doc, outDir, index } = splitPdf(positionals[0], {
    doc: values.doc,
    out: values.out,
    first: values.first ? Number(values.first) : undefined,
    last: values.last ? Number(values.last) : undefined,
    codeRe: values["code-regex"],
    chunk: values.chunk ? Number(values.chunk) : undefined,
  });
  const chunked = index.sections.filter((s) => /^p\d+-\d+$/.test(s.code)).length;
  console.log(
    `${doc}: ${index.range[1] - index.range[0] + 1} pages → ${index.sections.length} sections (~${fmtTokens(index.approxTokens)} tokens of text)`
  );
  if (chunked) {
    console.log(
      `${chunked} section(s) had no printed identifier and were grouped by page; try --code-regex for this document.`
    );
  }
  console.log(`Index: ${join(outDir, "index.md")}`);
});
