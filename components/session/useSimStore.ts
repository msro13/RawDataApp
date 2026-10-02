import { useEffect, useState } from "react";

import type { SimStore } from "@/sim/core/store";

// The latest snapshot of a SimStore, re-rendering at most `hz` times a
// second (every publish when omitted).
export function useSimStore<S>(store: SimStore<S>, hz?: number): S {
  const [value, setValue] = useState(store.get);
  useEffect(() => {
    setValue(store.get());
    return store.subscribe(setValue, hz);
  }, [store, hz]);
  return value;
}
