// Scoring helpers shared by the game's reports: the landing report
// (landing.ts) and the memory-item debriefs (sim/failures/assess.ts).
// A report is 100 less the points each figure loses outside its band.

// "info": shown, not judged (a memory item that does not apply, or that
// cannot be checked).
export type Verdict = "good" | "fair" | "poor" | "info";
export type ReportItem = {
  label: string;
  value: string;
  verdict: Verdict;
  lost: number;
  ref?: string; // the FCOM or QRH page the item comes from
};

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Points lost past a band: `per` for each unit beyond it, at most `cap`.
export const beyond = (v: number, lo: number, hi: number, per: number, cap: number) =>
  Math.min(cap, (v < lo ? lo - v : v > hi ? v - hi : 0) * per);

// Good inside `good`, fair inside `fair`, poor outside both.
export const verdict = (v: number, good: [number, number], fair: [number, number]): Verdict =>
  v >= good[0] && v <= good[1] ? "good" : v >= fair[0] && v <= fair[1] ? "fair" : "poor";

// The touchdown's sink rate, as every report judges it (the landing game's
// and the memory items'): good to 240 fpm, fair to 400, 40 points lost per
// 360 fpm beyond 240, at most 40 (one cap for both since 1 Dec 2026: the
// W/S AHEAD caution's was 30).
export const sinkItem = (sinkFpm: number, label = "Sink rate"): ReportItem => ({
  label,
  value: `${Math.round(sinkFpm)} fpm`,
  verdict: verdict(sinkFpm, [0, 240], [0, 400]),
  lost: beyond(sinkFpm, 0, 240, 40 / 360, 40),
});

export const signed = (v: number, unit: string) => `${v > 0 ? "+" : ""}${Math.round(v)} ${unit}`;

// The score: 100 less the points lost, 0 after a crash.
export const scoreOf = (items: readonly ReportItem[], crashed: boolean) =>
  crashed ? 0 : clamp(Math.round(100 - items.reduce((a, i) => a + i.lost, 0)), 0, 100);

export function gradeOf(score: number): string {
  if (score >= 90) return "Butter";
  if (score >= 75) return "Smooth";
  if (score >= 60) return "Firm";
  if (score >= 40) return "Hard";
  return "Rough";
}
