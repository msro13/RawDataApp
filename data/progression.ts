// The pilot's rank and what earns it (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): experience points from flying and training,
// never bought. Worked out from the histories the device keeps
// (components/progress/xp.ts), so every flight since the first counts.

export const XP = {
  // A landing that did not crash: a base, a point for every ten of the
  // score, and five a star (the Career level's thresholds, else the
  // Challenge's, data/feel.ts).
  landing: { base: 10, scorePerPoint: 10, perStar: 5 },
  // A Career level's first star.
  levelStar: 30,
  // A memory-item drill's debrief, by its score (sim/failures/assess.ts:
  // Good 75, Marginal 40).
  drill: { good: 50, fair: 35, poor: 20, goodFrom: 75, fairFrom: 40 },
  // Tasksharing: each correct answer, practice or quiz.
  perCorrect: 2,
  // A command upgrade interview to its verdict.
  interview: 60,
} as const;

// The ranks, from the first lesson to the training department.
export const RANKS = [
  { title: "Cadet", xp: 0 },
  { title: "Second Officer", xp: 300 },
  { title: "First Officer", xp: 1000 },
  { title: "Senior First Officer", xp: 2500 },
  { title: "Captain", xp: 5000 },
  { title: "Training Captain", xp: 10000 },
] as const;

export type Rank = (typeof RANKS)[number];

// Currency (components/progress/streak.ts): the days in a row with a
// landing or a drill, one missed day a week forgiven (the standby day);
// recent, three landings in 90 days (the rule for carrying passengers).
export const CURRENCY = {
  standbyEveryDays: 7,
  recentDays: 90,
  recentLandings: 3,
} as const;
