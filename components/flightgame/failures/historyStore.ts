// The memory-item debriefs (history.ts) kept on the device (components/storage).
import { createStore } from "@/components/storage/store";

import {
  newFailureEntry,
  parseFailureHistory,
  serializeFailureHistory,
  withFailure,
  type FailureEntry,
} from "./history";

export const failureHistoryStore = createStore<FailureEntry[]>(
  "failure-history.json",
  parseFailureHistory,
  [],
  serializeFailureHistory
);

export function noteFailure(e: Omit<FailureEntry, "id" | "at">): FailureEntry {
  const entry = newFailureEntry(e);
  failureHistoryStore.set(withFailure(failureHistoryStore.get(), entry));
  return entry;
}
