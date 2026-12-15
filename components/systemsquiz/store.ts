// The A320 Systems Quiz's results, kept on the device (one text,
// components/storage) and shown in Profile and on Train.
import { createStore } from "@/components/storage/store";

import { parseResults, serializeResults, type SystemsResult } from "./quiz";

export const systemsResultsStore = createStore<SystemsResult[]>("systems-quiz-results.json", parseResults, [], serializeResults);

export function useSystemsResults(): SystemsResult[] {
  return systemsResultsStore.use() ?? [];
}

export function recordSystemsResult(r: SystemsResult): void {
  systemsResultsStore.set([...systemsResultsStore.get(), r]);
}
