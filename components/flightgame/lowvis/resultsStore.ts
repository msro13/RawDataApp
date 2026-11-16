// The low visibility training's results (results.ts) on the device, as a
// store the screens read (components/storage).
import { createStore } from "@/components/storage/store";
import type { Verdict } from "@/sim/game/landing";
import type { LowVisId } from "@/sim/game/lowvis";

import { parseResults, withResult, type LowVisResults } from "./results";

export const lowVisResultsStore = createStore<LowVisResults>("lowvis-results.json", parseResults, {}, (v) => JSON.stringify(v));

export const noteLowVisResult = (id: LowVisId, verdict: Verdict) =>
  lowVisResultsStore.set(withResult(lowVisResultsStore.get(), id, verdict));
