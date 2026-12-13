// The pilot's progress in one (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): the Career, the rank, currency and the
// badges, all from the histories (useProgress.ts reads them). And what one
// flight changed, for its report: the points gained, a new rank, new
// badges. Pure: tested in components/__tests__/progress.test.ts.
import type { Badge, BadgeId } from "@/data/badges";

import { earnedBadges, newBadges } from "./badges";
import { careerProgress, careerResults, type CareerProgress } from "./career";
import { currencyOf, type Currency } from "./streak";
import { rankOf, xpOf, type ProgressSources, type RankState } from "./xp";

export type Progress = {
  career: CareerProgress;
  xp: number;
  rank: RankState;
  currency: Currency;
  badges: Set<BadgeId>;
  landings: number;
};

export function progressOf(src: ProgressSources, now: Date = new Date()): Progress {
  const career = careerProgress(careerResults(src.landings, src.drills));
  const currency = currencyOf(
    src.landings.map((e) => e.at),
    src.drills.map((e) => e.at),
    now
  );
  const xp = xpOf(src);
  return { career, xp, rank: rankOf(xp), currency, badges: earnedBadges(src, career, currency), landings: src.landings.length };
}

export type Awards = { xp: number; rankUp: RankState | null; badges: Badge[] };

// What a flight earned: the progress before it against the progress after.
export function awardsOf(before: Progress, after: Progress): Awards {
  return {
    xp: Math.max(0, after.xp - before.xp),
    rankUp: after.rank.index > before.rank.index ? after.rank : null,
    badges: newBadges(before.badges, after.badges),
  };
}
