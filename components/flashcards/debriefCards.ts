// A memory-item debrief as flashcards (decided 8 Dec 2026, the user: the
// debrief after a drill, in place of the list on the report card): a
// summary card, then one card per item of the report (sim/failures/assess.ts)
// with what the QRH asks and what was done, then the procedure in its
// order (data/memoryitems.ts). Pure: the deck is drawn by DebriefDeck.tsx.
import { cardOfDrill, type MemoryCard } from "@/data/memoryitems";
import type { ReportItem, Verdict } from "@/sim/game/score";

export type DebriefItemCard = {
  kind: "item";
  n: number; // from 1
  callout: boolean; // the callout chip's item
  item: string; // "THR LEVERS AT TOGA", or "Callout"
  action: string; // "SET OR CONFIRM", or the callout's words
  value: string; // what was done: "1.8 s", "not set"
  verdict: Verdict;
  headline: string; // the verdict in words
  lost: number; // points lost, rounded
  ref?: string;
};

export type DebriefSummaryCard = {
  kind: "summary";
  title: string;
  score: number;
  grade: string;
  crashed: boolean;
  tally: Record<Exclude<Verdict, "info">, number>;
  verdicts: Verdict[]; // each item's, in order
};

export type DebriefProcedureCard = { kind: "procedure"; card: MemoryCard };

export type DebriefCard = DebriefSummaryCard | DebriefItemCard | DebriefProcedureCard;

// The report as it comes: the drill and its items.
export type DebriefReport = {
  failure: string;
  title: string;
  score: number;
  grade: string;
  crashed: boolean;
  items: readonly ReportItem[];
};

// A report row's label is printed as the QRH line ("THR LEVERS .... TOGA"),
// the callout's in quotes; a figure of the run ("Lowest height") stands alone.
export function splitLabel(label: string): { callout: boolean; item: string; action: string } {
  const quoted = /^"(.*)"$/.exec(label.trim());
  if (quoted) return { callout: true, item: "Callout", action: quoted[1] };
  const k = label.indexOf(" .... ");
  if (k < 0) return { callout: false, item: label, action: "" };
  return { callout: false, item: label.slice(0, k), action: label.slice(k + 6) };
}

// The verdict in words, for the card's pill. A timed item that was never
// done reads "Missed"; late is "fair".
export function headlineOf(i: Pick<ReportItem, "verdict" | "value">): string {
  switch (i.verdict) {
    case "good":
      return "Well done";
    case "fair":
      return "Could be better";
    case "poor":
      return /^not |^no /.test(i.value) ? "Missed" : "Not right";
    case "info":
      return "Not scored";
  }
}

export function debriefCards(r: DebriefReport): DebriefCard[] {
  const items: DebriefItemCard[] = r.items.map((i, k) => ({
    kind: "item",
    n: k + 1,
    ...splitLabel(i.label),
    value: i.value,
    verdict: i.verdict,
    headline: headlineOf(i),
    lost: Math.round(i.lost),
    ref: i.ref,
  }));
  const tally = { good: 0, fair: 0, poor: 0 };
  for (const i of r.items) if (i.verdict !== "info") tally[i.verdict] += 1;
  const summary: DebriefSummaryCard = {
    kind: "summary",
    title: r.title,
    score: r.score,
    grade: r.grade,
    crashed: r.crashed,
    tally,
    verdicts: r.items.map((i) => i.verdict),
  };
  const card = cardOfDrill(r.failure);
  return [summary, ...items, ...(card ? [{ kind: "procedure" as const, card }] : [])];
}

// The score's colour band, as the report card has it.
export const scoreTone = (score: number, crashed: boolean): Verdict =>
  crashed ? "poor" : score >= 75 ? "good" : score >= 40 ? "fair" : "poor";
