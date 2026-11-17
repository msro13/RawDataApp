import { useCallback, useSyncExternalStore } from "react";

import type { SimStore } from "@/sim/core/store";

// The latest snapshot of a SimStore, re-rendering at most `hz` times a
// second (every publish when omitted).
export function useSimStore<S>(store: SimStore<S>, hz?: number): S {
  const subscribe = useCallback((changed: () => void) => store.subscribe(changed, hz), [store, hz]);
  return useSyncExternalStore(subscribe, store.get, store.get);
}
