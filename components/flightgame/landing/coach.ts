// The Challenge report's coach (13 Dec 2026, the plan's "Fun and
// progression" row): one headline for the grade, and one tip, for the
// figure that cost the most points (ReportItem.lost), not a list of
// everything. The words are in data/coachTips.ts. Pure; tested in
// components/__tests__/challengeFeel.test.ts.
import { HEADLINES, PRAISE, TIPS } from "@/data/coachTips";
import type { LandingReport, Touchdown } from "@/sim/game/landing";

export type Coaching = { headline: string; tip: string; about: string | null };

// flareFt: where the aircraft flown begins its flare (FlareSpec.beginFt).
export function coach(report: LandingReport, td: Touchdown, flareFt = 30): Coaching {
  const headline = HEADLINES[report.grade] ?? "";
  const costly = report.items
    .map((item, k) => ({ item, k }))
    .filter(({ item }) => item.lost > 0)
    // The costliest first; of two the same, the report's order.
    .sort((a, b) => b.item.lost - a.item.lost || a.k - b.k);
  for (const { item } of costly) {
    const tip = TIPS[item.label]?.(td, flareFt);
    if (tip) return { headline, tip, about: item.label };
  }
  return { headline, tip: PRAISE, about: null };
}
