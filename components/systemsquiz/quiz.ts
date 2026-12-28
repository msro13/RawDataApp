// The A320 Systems Quiz (15 Dec 2026, the user: "a new section called A320
// Systems Quiz where the user will get some random 10 questions from that
// json and his scores will be saved in his profile"): ten questions drawn
// at random from the bank (data/a320Systems.ts), four options each; every
// finished quiz is one result in the pilot's record, shown in Profile and
// on Train. Pure functions; the store is store.ts, the screen
// app/systemsquiz.tsx, tests in components/__tests__/systemsquiz.test.ts.
import type { SystemsLetter, SystemsQuestion } from "@/data/a320Systems";

export const SYSTEMS_QUIZ_LENGTH = 10;
export const MAX_RESULTS = 500; // the oldest go once the file holds this many

// `n` questions from the bank, at random, none twice, in the order drawn
// (a partial Fisher–Yates shuffle). `random` is Math.random's shape, for
// the tests.
export function drawQuestions<T>(bank: readonly T[], n = SYSTEMS_QUIZ_LENGTH, random: () => number = Math.random): T[] {
  const pool = bank.slice();
  const count = Math.min(n, pool.length);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

// One finished quiz: when, the score, how long it took, and the questions
// missed by their ID in the bank.
export type SystemsResult = {
  id: string;
  at: string; // ISO 8601
  correct: number;
  total: number;
  durationS: number;
  missed: number[];
  // IDs answered correctly in this quiz or in unscored practice before
  // the next quiz. Older records only know which questions were missed.
  cleared?: number[];
};

export type SystemsAnswer = { questionId: number; chosen: SystemsLetter; right: boolean };

export function resultOf(answers: readonly SystemsAnswer[], startedAt: number, now = Date.now()): SystemsResult {
  return {
    id: `sq-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    at: new Date(now).toISOString(),
    correct: answers.filter((a) => a.right).length,
    total: answers.length,
    durationS: startedAt > 0 ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0,
    missed: answers.filter((a) => !a.right).map((a) => a.questionId),
    cleared: answers.filter((a) => a.right).map((a) => a.questionId),
  };
}

// Most recent misses first. A correct answer clears an earlier miss and a
// later miss brings it back. Never change the score or the historical misses.
export function reviewQuestions(results: readonly SystemsResult[], bank: readonly SystemsQuestion[]): SystemsQuestion[] {
  const pending = new Set<number>();
  for (const r of results) {
    for (const id of r.missed) {
      pending.delete(id);
      pending.add(id);
    }
    for (const id of r.cleared ?? []) pending.delete(id);
  }
  const byId = new Map(bank.map(q => [q.id, q]));
  return [...pending].reverse().flatMap(id => byId.get(id) ?? []);
}

export function afterReview(results: readonly SystemsResult[], answers: readonly SystemsAnswer[]): SystemsResult[] {
  const last = results.at(-1);
  if (!last) return [];
  const cleared = new Set(last.cleared);
  for (const a of answers) if (a.right) cleared.add(a.questionId);
  return [...results.slice(0, -1), { ...last, cleared: [...cleared] }];
}

export function quizRound(practice: boolean, results: readonly SystemsResult[], bank: readonly SystemsQuestion[]) {
  const questions = practice ? reviewQuestions(results, bank).slice(0, SYSTEMS_QUIZ_LENGTH) : drawQuestions(bank);
  return { practice, questions };
}

export const scorePct = (r: Pick<SystemsResult, "correct" | "total">) => (r.total > 0 ? Math.round((100 * r.correct) / r.total) : 0);

export function parseResults(text: string | null): SystemsResult[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1 || !Array.isArray(o.results)) return null;
    const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
    const out: SystemsResult[] = [];
    for (const r of o.results) {
      if (!r || typeof r.id !== "string" || typeof r.at !== "string") continue;
      const total = n(r.total);
      if (total === 0) continue;
      out.push({
        id: r.id,
        at: r.at,
        correct: Math.min(n(r.correct), total),
        total,
        durationS: n(r.durationS),
        missed: Array.isArray(r.missed) ? r.missed.filter((m: unknown): m is number => typeof m === "number") : [],
        ...(Array.isArray(r.cleared) ? { cleared: r.cleared.filter(Number.isInteger) } : {}),
      });
    }
    return out;
  } catch {
    return null;
  }
}

export const serializeResults = (results: readonly SystemsResult[]) => JSON.stringify({ v: 1, results: results.slice(-MAX_RESULTS) });

export type SystemsSummary = { count: number; bestPct: number; lastPct: number; averagePct: number; lastAt: string };

export function summarizeResults(results: readonly SystemsResult[]): SystemsSummary | null {
  if (results.length === 0) return null;
  const pcts = results.map(scorePct);
  const last = results[results.length - 1];
  return {
    count: results.length,
    bestPct: Math.max(...pcts),
    lastPct: pcts[pcts.length - 1],
    averagePct: Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length),
    lastAt: last.at,
  };
}

// The systems the pilot misses most, from every quiz kept: each system's
// misses, most first, then by name; at most `limit`.
export function weakestSystems(results: readonly SystemsResult[], bank: readonly SystemsQuestion[], limit = 3): { system: string; misses: number }[] {
  const systemOf = new Map(bank.map((q) => [q.id, q.system]));
  const misses = new Map<string, number>();
  for (const r of results) {
    for (const id of r.missed) {
      const s = systemOf.get(id);
      if (s) misses.set(s, (misses.get(s) ?? 0) + 1);
    }
  }
  return [...misses.entries()]
    .map(([system, n]) => ({ system, misses: n }))
    .sort((a, b) => b.misses - a.misses || a.system.localeCompare(b.system))
    .slice(0, limit);
}

// The Train row's and Profile's line.
export function summaryLine(s: SystemsSummary | null): string {
  if (!s) return `${SYSTEMS_QUIZ_LENGTH} random questions on the A320's systems, from the FCOM`;
  return `Best ${s.bestPct}% · last ${s.lastPct}% · ${s.count} ${s.count === 1 ? "quiz" : "quizzes"}`;
}
