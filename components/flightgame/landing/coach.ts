// The Challenge report's coach (13 Dec 2026, the plan's "Fun and
// progression" row): one headline for the grade, and one tip, for the
// figure that cost the most points (ReportItem.lost), not a list of
// everything. A tail strike comes before them all (28 Dec 2026, the user).
// The words are in data/coachTips.ts. Pure; tested in
// components/__tests__/challengeFeel.test.ts.
import { HEADLINES, PRAISE, TAIL_STRIKE_HEADLINE, TIPS } from "@/data/coachTips";
import { struckTail, TAIL_STRIKE, type LandingReport, type Touchdown } from "@/sim/game/landing";

export type Coaching = { headline: string; tip: string; about: string | null };

// flareFt: where the aircraft flown begins its flare (FlareSpec.beginFt).
export function coach(report: LandingReport, td: Touchdown, flareFt = 30): Coaching {
  if (struckTail(report) && !report.crashed)
    return { headline: TAIL_STRIKE_HEADLINE, tip: TIPS[TAIL_STRIKE](td, flareFt) ?? PRAISE, about: TAIL_STRIKE };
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
