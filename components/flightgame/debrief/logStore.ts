// The approach log on the device (log.ts says what it holds), as an
// external store the screens read with useSyncExternalStore.
import { createStore } from "@/components/storage/store";
import type { ApproachFacts } from "@/sim/game/approach";

import { newApproach, parseLog, serializeLog, type LoggedApproach, type LoggedSetup } from "./log";

export const approachLogStore = createStore<LoggedApproach[]>("approach-log.json", parseLog, [], serializeLog);

// Newest last; empty on the web's static render.
export const useApproachLog = (): LoggedApproach[] => approachLogStore.use() ?? [];

export function logApproach(setup: LoggedSetup, facts: ApproachFacts): LoggedApproach {
  const entry = newApproach(setup, facts);
  approachLogStore.set([...approachLogStore.get(), entry]);
  return entry;
}

export const clearApproachLog = () => approachLogStore.set([]);
