// The Task Sharing module's saved state, as external stores the screens
// read with useSyncExternalStore: the user's procedures (procedures.ts,
// their changes on the Airbus default) and their history (history.ts).
// Each is one text on the device (components/storage/textStore), read once
// and written on every change. On the web's static render nothing is known
// (undefined), so the page and its first render agree, and the saved state
// follows at once.
import { useMemo, useSyncExternalStore } from "react";

import { readText, writeText } from "@/components/storage/textStore";
import { flightPhases, type FlightPhase } from "@/data/tasksharing";

import { newRun, parseRuns, serializeRuns, type Run } from "./history";
import { applyOverrides, EMPTY_OVERRIDES, parseOverrides, type Overrides } from "./procedures";

function createStore<T>(name: string, parse: (text: string | null) => T | null, fallback: T, serialize: (v: T) => string) {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const get = () => {
    if (value === undefined) value = parse(readText(name)) ?? fallback;
    return value;
  };
  const set = (next: T) => {
    value = next;
    writeText(name, serialize(next));
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const unknown = () => undefined;
  const use = () => useSyncExternalStore(subscribe, get, unknown);
  return { get, set, subscribe, use };
}

export const proceduresStore = createStore<Overrides>("tasksharing-procedures.json", parseOverrides, EMPTY_OVERRIDES, JSON.stringify);
export const historyStore = createStore<Run[]>("tasksharing-history.json", parseRuns, [], serializeRuns);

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

export const clearHistory = () => historyStore.set([]);
