// Which questions a quiz asks (decided 14 Nov 2026, the user: ten a quiz,
// not the whole bank of every action done by one pilot).
//
// - Every question the tester got wrong comes back in the next quiz, first,
//   up to ten (the ones missed longest ago first), until they answer it
//   right once.
// - New questions fill the rest, at random among those not asked yet, so
//   the whole bank is covered before anything repeats. Once every question
//   has been asked, the ones asked longest ago come round again.
// - A quiz opened from one phase does the same within that phase; a phase
//   with fewer than ten questions asks them all.
//
// What was asked and missed is kept on the device (QuizMemory, the store in
// stores.ts), noted as each question is answered. Pure functions; tested in
// components/__tests__/tasksharing.test.ts.

export const QUIZ_LENGTH = 10;
const MAX_IDS = 5000; // of each list kept; the bank holds a few hundred

// Question IDs (the procedures' item IDs), oldest first: every one asked
// (the last answer at the end), and those whose last answer was wrong.
export type QuizMemory = { asked: string[]; missed: string[] };
export const EMPTY_MEMORY: QuizMemory = { asked: [], missed: [] };

const ids = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x.length > 0))] : [];

export function parseMemory(text: string | null): QuizMemory | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1) return null;
    return { asked: ids(o.asked), missed: ids(o.missed) };
  } catch {
    return null;
  }
}

export const serializeMemory = (m: QuizMemory) =>
  JSON.stringify({ v: 1, asked: m.asked.slice(-MAX_IDS), missed: m.missed.slice(-MAX_IDS) });

// An answer: the question goes to the end of the asked (the most recent);
// wrong, it is missed (and waits longest from now); right, it is no longer.
export function noteAnswer(m: QuizMemory, id: string, right: boolean): QuizMemory {
  const missed = m.missed.filter((x) => x !== id);
  if (!right) missed.push(id);
  return { asked: [...m.asked.filter((x) => x !== id), id], missed };
}

// A flagged question (flags.ts): a miss on it is forgotten, so it does not
// come back first; it stays asked.
export const forgetMiss = (m: QuizMemory, id: string): QuizMemory => ({ asked: m.asked, missed: m.missed.filter((x) => x !== id) });

type Random = () => number;

function shuffle<T>(arr: T[], random: Random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The questions of the pool still to review.
export const toReview = <T extends { id: string }>(pool: T[], m: QuizMemory): T[] => {
  const byId = new Map(pool.map((i) => [i.id, i]));
  return m.missed.map((id) => byId.get(id)).filter((i): i is T => i !== undefined);
};

// A quiz from the pool: its questions in the order to ask them (shuffled,
// so the ones to review are not all first), and which of them are back to
// review.
export function pickQuiz<T extends { id: string }>(
  pool: T[],
  m: QuizMemory,
  n = QUIZ_LENGTH,
  random: Random = Math.random
): { items: T[]; review: string[] } {
  const chosen: T[] = [];
  const taken = new Set<string>();
  const take = (list: T[], max: number) => {
    for (const it of list) {
      if (chosen.length >= max) break;
      if (taken.has(it.id)) continue;
      chosen.push(it);
      taken.add(it.id);
    }
  };
  // The missed ones, longest missed first.
  take(toReview(pool, m), n);
  const review = chosen.map((i) => i.id);
  // Then the ones not asked yet.
  const asked = new Set(m.asked);
  take(
    shuffle(
      pool.filter((i) => !asked.has(i.id)),
      random
    ),
    n
  );
  // Then, once the pool has all been asked, at random among the older
  // half of it (and at least as many as still needed), so the order of a
  // round is not the last one's again.
  const need = n - chosen.length;
  if (need > 0) {
    const byId = new Map(pool.map((i) => [i.id, i]));
    const old = m.asked.map((id) => byId.get(id)).filter((i): i is T => i !== undefined && !taken.has(i.id));
    const span = Math.min(old.length, Math.max(need, Math.ceil(old.length / 2)));
    take(shuffle(old.slice(0, span), random), n);
  }
  return { items: shuffle(chosen, random), review };
}
