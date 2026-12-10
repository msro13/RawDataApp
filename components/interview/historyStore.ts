// The interviews kept on the device (components/storage): each one saved
// turn by turn, so one left half-way can be carried on.
import { createStore } from "@/components/storage/store";

import { parseEntries, withEntry, type InterviewEntry } from "./interview";

export const interviewStore = createStore<InterviewEntry[]>("interview-history.json", parseEntries, [], (v) => JSON.stringify(v));

export function saveInterview(e: InterviewEntry): void {
  interviewStore.set(withEntry(interviewStore.get(), e));
}

export function removeInterview(id: string): void {
  interviewStore.set(interviewStore.get().filter((e) => e.id !== id));
}

export const interviewById = (id: string | undefined) => (id ? (interviewStore.get().find((e) => e.id === id) ?? null) : null);
