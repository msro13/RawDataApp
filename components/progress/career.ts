// The Career's progress (13 Dec 2026, the plan's "Fun and progression"
// row, Phase 2): each level's best stars, which levels and chapters are
// open, and the next to fly, worked out from the histories the device
// already keeps (a landing's or a drill's debrief carrying its level), so
// nothing new is stored. The levels in data/career.ts. Pure: tested in
// components/__tests__/progress.test.ts.
import { CHAPTERS, LEVELS, type CareerLevel, type Chapter } from "@/data/career";
import { MAX_STARS, type StarScores } from "@/data/feel";
import type { WindSetting } from "@/sim/world/wind";

export type CareerResult = { level: string; score: number; crashed: boolean; scoring?: number };

export const levelById = (id: string | null | undefined): CareerLevel | null => LEVELS.find((l) => l.id === id) ?? null;
export const chapterOf = (l: CareerLevel): Chapter => CHAPTERS.find((c) => c.id === l.chapter)!;

// The stars a score wins against thresholds (one to five); a crash
// wins none.
export function starsAt(score: number, crashed: boolean, thresholds: StarScores): number {
  if (crashed) return 0;
  return thresholds.filter((t) => score >= t).length;
}

export type LevelState = { level: CareerLevel; stars: number; best: number | null; open: boolean };
export type ChapterState = { chapter: Chapter; levels: LevelState[]; stars: number; max: number; open: boolean };
export type CareerProgress = {
  chapters: ChapterState[];
  stars: number;
  max: number;
  next: LevelState | null; // the level to fly next; null once every star is won
};

// The results from the histories: every landing or drill flown as a level.
export function careerResults(
  landings: readonly { level?: string; report: { score: number; crashed: boolean; scoring?: number } }[],
  drills: readonly { level?: string; report: { score: number; crashed: boolean; scoring?: number } }[]
): CareerResult[] {
  const out: CareerResult[] = [];
  for (const e of [...landings, ...drills]) {
    if (e.level) out.push({ level: e.level, score: e.report.score, crashed: e.report.crashed, scoring: e.report.scoring });
  }
  return out;
}

// Where the pilot is on the ladder. A level opens once the one before it
// has a star; a chapter's first level also needs the chapter's gate, the
// stars won in the chapter before.
export function careerProgress(results: readonly CareerResult[]): CareerProgress {
  // The stars stay won whatever the scoring was; the best score is the best
  // under the latest it was flown with (sim/game/landing.ts, SCORING).
  const best = new Map<string, { stars: number; score: number; scoring: number }>();
  for (const r of results) {
    const level = levelById(r.level);
    if (!level) continue;
    const stars = starsAt(r.score, r.crashed, level.stars);
    const was = best.get(level.id);
    const scoring = r.scoring ?? 0;
    const score = r.crashed ? 0 : r.score;
    const same = was?.scoring === scoring;
    best.set(level.id, {
      stars: Math.max(was?.stars ?? 0, stars),
      score: was && !same ? (scoring > was.scoring ? score : was.score) : Math.max(was?.score ?? 0, score),
      scoring: Math.max(was?.scoring ?? 0, scoring),
    });
  }
  const chapters: ChapterState[] = [];
  let prevStarred = true; // the level before the first is "done"
  let prevChapterStars = 0;
  for (const chapter of CHAPTERS) {
    const open = chapters.length === 0 || (prevStarred && prevChapterStars >= chapter.gate);
    const levels: LevelState[] = [];
    for (const level of LEVELS.filter((l) => l.chapter === chapter.id)) {
      const b = best.get(level.id);
      const stars = b?.stars ?? 0;
      levels.push({ level, stars, best: b ? b.score : null, open: open && prevStarred });
      prevStarred = stars > 0;
    }
    const stars = levels.reduce((n, l) => n + l.stars, 0);
    chapters.push({ chapter, levels, stars, max: MAX_STARS * levels.length, open });
    prevChapterStars = stars;
  }
  const all = chapters.flatMap((c) => c.levels);
  const next = all.find((l) => l.open && l.stars === 0) ?? all.find((l) => l.open && l.stars < MAX_STARS) ?? null;
  return {
    chapters,
    stars: all.reduce((n, l) => n + l.stars, 0),
    max: MAX_STARS * all.length,
    next,
  };
}

// The level after this one, if it is open once this one has a star.
export function levelAfter(id: string): CareerLevel | null {
  const i = LEVELS.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
}

// Stars as a line: "★★★☆☆".
export const starText = (n: number) => "★".repeat(n) + "☆".repeat(MAX_STARS - n);

// The level's open state in a progress.
export const levelState = (p: CareerProgress, id: string): LevelState | null =>
  p.chapters.flatMap((c) => c.levels).find((l) => l.level.id === id) ?? null;

// The game's address for a level: a landing by `mode=career`, a drill by
// its own mode with the level kept for its debrief.
export function levelRoute(l: CareerLevel): { pathname: "/flightgame/play"; params: Record<string, string> } {
  return l.drill
    ? { pathname: "/flightgame/play", params: { mode: "drill", failure: l.drill, level: l.id } }
    : { pathname: "/flightgame/play", params: { mode: "career", level: l.id } };
}

// Conditions in a line: "Wind 270/10 · light turbulence · cloud 300 ft".
export function conditionsText(w: WindSetting | undefined, ceilingFt: number | null | undefined): string {
  const wind = !w || w.speedKt === 0 ? "Calm" : `Wind ${String(w.fromDeg).padStart(3, "0")}/${w.speedKt}${w.gustKt && w.gustKt > w.speedKt ? `G${w.gustKt}` : ""}`;
  const turb = w?.turbulence && w.turbulence !== "NONE" ? `${w.turbulence.toLowerCase()} turbulence` : null;
  const cloud = typeof ceilingFt === "number" ? `cloud ${ceilingFt} ft` : null;
  return [wind, turb, cloud].filter(Boolean).join(" · ");
}

// A level's conditions in a line; a drill's "Memory items".
export const levelConditions = (l: CareerLevel): string => (l.drill ? "Memory items" : conditionsText(l.wind, l.ceilingFt));

// What a level's landing (or drill) did on the ladder, for its report: the
// stars it won, the line under the grade, whether to celebrate (a better
// best, a level opened) and the level opened by it, if any.
export type CareerOutcome = { stars: number; subtitle: string; celebrate: boolean; opened: CareerLevel | null };

export function careerOutcome(level: CareerLevel, score: number, crashed: boolean, before: CareerProgress, after: CareerProgress): CareerOutcome {
  const stars = starsAt(score, crashed, level.stars);
  const was = levelState(before, level.id)?.stars ?? 0;
  const now = levelState(after, level.id)?.stars ?? 0;
  const next = levelAfter(level.id);
  const opened = next && levelState(after, next.id)?.open && !levelState(before, next.id)?.open ? next : null;
  if (opened) {
    const chapter = chapterOf(opened);
    const line = chapter.id !== level.chapter ? `${chapter.title} is open` : `Next: ${opened.title}`;
    return { stars, subtitle: line, celebrate: true, opened };
  }
  if (now > was) return { stars, subtitle: `${now} ${now === 1 ? "star" : "stars"}: your best here`, celebrate: true, opened: null };
  if (stars === 0 && was === 0) return { stars, subtitle: `Score ${level.stars[0]} for a star`, celebrate: false, opened: null };
  // A star won but the next chapter still shut: its gate.
  if (next && chapterOf(next).id !== level.chapter && !levelState(after, next.id)?.open) {
    const c = after.chapters.find((x) => x.chapter.id === level.chapter);
    const need = chapterOf(next).gate - (c?.stars ?? 0);
    if (need > 0) return { stars, subtitle: `${need} more ${need === 1 ? "star" : "stars"} here to open ${chapterOf(next).title}`, celebrate: false, opened: null };
  }
  return { stars, subtitle: was > 0 ? `Your best here: ${was} ${was === 1 ? "star" : "stars"}` : "", celebrate: false, opened: null };
}
