import { Buffer } from "node:buffer";

// Builds small text PDFs for the intake tests: one page per entry, lines
// drawn top to bottom in Helvetica, so pdftotext reads them back.
export function makePdf(pages) {
  const esc = (s) => s.replace(/[\\()]/g, (c) => `\\${c}`);
  const bodies = {
    1: "<< /Type /Catalog /Pages 2 0 R >>",
    3: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  };
  const kids = [];
  let id = 4;
  for (const lines of pages) {
    const pageId = id++;
    const contentId = id++;
    kids.push(`${pageId} 0 R`);
    const stream = [
      "BT",
      "/F1 10 Tf",
      "12 TL",
      "40 800 Td",
      ...lines.map((l) => `(${esc(l)}) '`),
      "ET",
    ].join("\n");
    bodies[pageId] =
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;
    bodies[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  }
  bodies[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  for (let i = 1; i < id; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${bodies[i]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${id}\n0000000000 65535 f \n`;
  for (let i = 1; i < id; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${id} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

// An FCOM-like page: repeated manual header, a section title, body text and
// the printed identifier in the footer.
export function manualPage(title, body, footer) {
  return [
    "A320 FLIGHT CREW OPERATING MANUAL",
    "NORMAL PROCEDURES",
    title,
    "",
    ...body,
    ...Array(40).fill(""),
    footer ?? "",
  ];
}
