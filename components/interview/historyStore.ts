// The interviews kept on the device (components/storage): each one saved
// turn by turn, so one left half-way can be carried on.
import { createStore } from "@/components/storage/store";

import { parseEntries, withEntry, type InterviewEntry } from "./interview";
import { forgetVoice } from "./voiceFiles";

export const interviewStore = createStore<InterviewEntry[]>("interview-history.json", parseEntries, [], (v) => JSON.stringify(v));

export function saveInterview(e: InterviewEntry): void {
  interviewStore.set(withEntry(interviewStore.get(), e));
}

// Its recordings go with it.
export function removeInterview(id: string): void {
  interviewById(id)?.turns.forEach((t) => {
    if (t.role === "interviewer") forgetVoice(t.message);
  });
  interviewStore.set(interviewStore.get().filter((e) => e.id !== id));
}

export const interviewById = (id: string | undefined) => (id ? (interviewStore.get().find((e) => e.id === id) ?? null) : null);
