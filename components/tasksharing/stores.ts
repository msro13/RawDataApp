// The Task Sharing module's saved state, as external stores the screens
// read with useSyncExternalStore: the user's procedures (procedures.ts,
// their changes on the Airbus default), their history (history.ts), the
// quiz's memory of what was asked and missed (deck.ts) and the questions
// flagged as possibly incorrect, waiting for the next feedback (flags.ts).
// Each is one text on the device (components/storage/textStore), read once
// and written on every change. On the web's static render nothing is known
// (undefined), so the page and its first render agree, and the saved state
// follows at once.
import { useMemo } from "react";

import { createStore } from "@/components/storage/store";
import { flightPhases, type CrewRole, type FlightPhase, type TaskItem } from "@/data/tasksharing";

import { EMPTY_MEMORY, forgetMiss, noteAnswer, parseMemory, serializeMemory, type QuizMemory } from "./deck";
import { parseFlags, serializeFlags, withFlag, type Flaggable, type QuestionFlag } from "./flags";
import { newRun, parseRuns, serializeRuns, type Run } from "./history";
import { applyOverrides, defaultRoleOf, EMPTY_OVERRIDES, parseOverrides, withRole, type Overrides } from "./procedures";

export const proceduresStore = createStore<Overrides>("tasksharing-procedures.json", parseOverrides, EMPTY_OVERRIDES, JSON.stringify);
export const historyStore = createStore<Run[]>("tasksharing-history.json", parseRuns, [], serializeRuns);
export const quizMemoryStore = createStore<QuizMemory>("tasksharing-quiz.json", parseMemory, EMPTY_MEMORY, serializeMemory);
export const flagsStore = createStore<QuestionFlag[]>("tasksharing-flags.json", parseFlags, [], serializeFlags);

// The procedures in use: the phases (deleted ones apart), and the
// overrides behind them. `showDeleted` keeps deleted items in place,
// marked, for the editor.
export function useProcedures(showDeleted = false) {
  const overrides = proceduresStore.use() ?? EMPTY_OVERRIDES;
  const applied = useMemo(() => applyOverrides(flightPhases, overrides, showDeleted), [overrides, showDeleted]);
  return { ...applied, overrides, base: flightPhases, update: proceduresStore.set };
}

// One phase of the procedures in use, by ID.
export function usePhase(phaseId: string | undefined, showDeleted = false): FlightPhase | undefined {
  const { phases, deleted } = useProcedures(showDeleted);
  return phases.find((p) => p.id === phaseId) ?? deleted.find((p) => p.id === phaseId);
}

export function useHistory(): Run[] {
  return historyStore.use() ?? [];
}

export function recordRun(r: Omit<Run, "id" | "at">): Run {
  const run = newRun(r);
  historyStore.set([...historyStore.get(), run]);
  return run;
}

// Seconds since a start time (a Date.now(); 0 for none).
const since = (startedAt: number) => (startedAt > 0 ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : 0);

// A practice session on a phase, from the self-grades so far; nothing is
// recorded when nothing was graded.
export function recordPractice(phaseId: string, grades: Record<string, "correct" | "incorrect">, total: number, startedAt: number): Run | null {
  const graded = Object.values(grades);
  if (graded.length === 0) return null;
  return recordRun({
    kind: "practice",
    phaseId,
    correct: graded.filter((g) => g === "correct").length,
    answered: graded.length,
    total,
    durationS: since(startedAt),
  });
}

// A finished quiz, over one phase or (null) every phase.
export function recordQuiz(phaseId: string | null, correct: number, total: number, startedAt: number): Run | null {
  if (total === 0) return null;
  return recordRun({ kind: "quiz", phaseId, correct, answered: total, total, durationS: since(startedAt) });
}

// A quiz answer, noted at once: a quiz left halfway still brings its
// missed questions back.
export function recordAnswer(questionId: string, right: boolean): void {
  quizMemoryStore.set(noteAnswer(quizMemoryStore.get(), questionId, right));
}

// A quiz question flagged as possibly incorrect, with the tester's note:
// kept for their next feedback email (components/feedback).
export function flagIncorrect(item: Flaggable, note: string): void {
  flagsStore.set(withFlag(flagsStore.get(), item, note));
  quizMemoryStore.set(forgetMiss(quizMemoryStore.get(), item.id));
}

// A quiz question done otherwise in the tester's airline: who does it
// there, saved to their procedures as the editor would (a default item's
// role against the Airbus default's).
export function setAirlineRole(item: TaskItem, role: CrewRole): void {
  proceduresStore.set(withRole(proceduresStore.get(), item, defaultRoleOf(flightPhases, item.id) ?? item.role, role));
  quizMemoryStore.set(forgetMiss(quizMemoryStore.get(), item.id));
}

// The history, and with it the quiz's memory: the questions waiting for
// review and which were asked.
export const clearHistory = () => {
  historyStore.set([]);
  quizMemoryStore.set(EMPTY_MEMORY);
};
