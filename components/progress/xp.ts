// The pilot's experience and rank (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): worked out from the histories the device
// keeps, every landing, drill, Tasksharing answer and interview since the
// first, so nothing new is stored and nothing drifts. The table in
// data/progression.ts. Pure: tested in components/__tests__/progress.test.ts.
import type { FailureEntry } from "@/components/flightgame/failures/history";
import { starsOf } from "@/components/flightgame/feel";
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { isFinished, type InterviewEntry } from "@/components/interview/interview";
import type { Run } from "@/components/tasksharing/history";
import { RANKS, XP, type Rank } from "@/data/progression";

import { careerProgress, careerResults, levelById, starsAt } from "./career";

export type ProgressSources = {
  landings: readonly LandingEntry[];
  drills: readonly FailureEntry[];
  runs: readonly Run[];
  interviews: readonly InterviewEntry[];
};

export const NO_SOURCES: ProgressSources = { landings: [], drills: [], runs: [], interviews: [] };

// A landing's points: none for a crash.
export function landingXp(e: Pick<LandingEntry, "report" | "level">): number {
  const { score, crashed } = e.report;
  if (crashed) return 0;
  const level = levelById(e.level);
  const stars = level ? starsAt(score, crashed, level.stars) : starsOf(score, crashed);
  return XP.landing.base + Math.floor(score / XP.landing.scorePerPoint) + XP.landing.perStar * stars;
}

export function drillXp(e: Pick<FailureEntry, "report">): number {
  const { score, crashed } = e.report;
  const d = XP.drill;
  if (crashed) return d.poor;
  return score >= d.goodFrom ? d.good : score >= d.fairFrom ? d.fair : d.poor;
}

export function xpOf(src: ProgressSources): number {
  let xp = 0;
  for (const e of src.landings) xp += landingXp(e);
  for (const e of src.drills) xp += drillXp(e);
  for (const r of src.runs) xp += XP.perCorrect * Math.max(0, r.correct);
  for (const e of src.interviews) if (isFinished(e)) xp += XP.interview;
  const career = careerProgress(careerResults(src.landings, src.drills));
  for (const c of career.chapters) for (const l of c.levels) if (l.stars > 0) xp += XP.levelStar;
  return xp;
}

export type RankState = {
  rank: Rank;
  index: number; // 0: Cadet
  next: Rank | null;
  progress: number; // 0 to 1 toward the next
  toNext: number; // points still to go; 0 at the top
};

export function rankOf(xp: number): RankState {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].xp) index = i;
  const rank = RANKS[index];
  const next = index + 1 < RANKS.length ? RANKS[index + 1] : null;
  const progress = next ? Math.min(1, Math.max(0, (xp - rank.xp) / (next.xp - rank.xp))) : 1;
  return { rank, index, next, progress, toNext: next ? next.xp - xp : 0 };
}
