// The badges earned (13 Dec 2026, the plan's "Fun and progression" row,
// Phase 2): each a predicate over the histories, worked out afresh, so a
// badge is never lost or awarded twice. Their names and figures in
// data/badges.ts. Pure: tested in components/__tests__/progress.test.ts.
import { overallOf } from "@/components/interview/interview";
import { BADGE_FIGURES as F, BADGES, type Badge, type BadgeId } from "@/data/badges";

import type { CareerProgress } from "./career";
import type { Currency } from "./streak";
import type { ProgressSources } from "./xp";

const levelStarred = (career: CareerProgress, id: string) =>
  career.chapters.some((c) => c.levels.some((l) => l.level.id === id && l.stars > 0));

export function earnedBadges(src: ProgressSources, career: CareerProgress, currency: Currency): Set<BadgeId> {
  const out = new Set<BadgeId>();
  const landed = src.landings.filter((e) => !e.report.crashed);
  if (landed.length > 0) out.add("first");
  for (const e of landed) {
    const td = e.td;
    if (!td || td.bounced) continue;
    if (td.g <= F.greaserG) out.add("greaser");
    if (td.sinkFpm <= F.kissFpm) out.add("kiss");
    if (Math.abs(td.centreM) < F.centreM) out.add("centreline");
  }
  if (F.crosswindLevels.some((id) => levelStarred(career, id))) out.add("crosswind");
  if (levelStarred(career, F.cat1Level)) out.add("cat1");
  for (const e of src.drills) {
    if (e.report.crashed || e.report.score < F.drillScore) continue;
    if (e.report.failure === "WINDSHEAR") out.add("windshear");
    if (e.report.failure === "LOSS_OF_BRAKING") out.add("brakes");
  }
  if (src.runs.some((r) => r.kind === "quiz" && r.total >= F.quizQuestions && r.correct === r.total)) out.add("quiz");
  if (src.interviews.some((e) => overallOf(e)?.verdict === "recommend")) out.add("command");
  if (currency.longest >= F.currentDays) out.add("current7");
  if (src.landings.length >= F.landings) out.add("hundred");
  if (career.chapters.every((c) => c.levels.every((l) => l.stars > 0))) out.add("typeRated");
  return out;
}

// The badges in their order, earned first kept in place: for Profile.
export function badgeList(earned: ReadonlySet<BadgeId>): { badge: Badge; earned: boolean }[] {
  return BADGES.map((badge) => ({ badge, earned: earned.has(badge.id) }));
}

// The badges in `after` and not in `before`: a report's new ones.
export const newBadges = (before: ReadonlySet<BadgeId>, after: ReadonlySet<BadgeId>): Badge[] =>
  BADGES.filter((b) => after.has(b.id) && !before.has(b.id));
