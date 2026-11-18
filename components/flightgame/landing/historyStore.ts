// The landings (history.ts) kept on the device (components/storage).
import { createStore } from "@/components/storage/store";

import { newLanding, parseHistory, serializeHistory, withLanding, type LandingEntry } from "./history";

export const landingHistoryStore = createStore<LandingEntry[]>("landing-history.json", parseHistory, [], serializeHistory);

export function noteLanding(e: Omit<LandingEntry, "id" | "at">): LandingEntry {
  const entry = newLanding(e);
  landingHistoryStore.set(withLanding(landingHistoryStore.get(), entry));
  return entry;
}
