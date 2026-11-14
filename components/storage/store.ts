// A small piece of saved state as an external store that screens read with
// useSyncExternalStore: one text on the device (textStore), read once and
// written on every change. On the web's static render nothing is known
// (undefined), so the page and its first render agree, and the saved state
// follows at once.
import { useSyncExternalStore } from "react";

import { readText, writeText } from "./textStore";

export function createStore<T>(name: string, parse: (text: string | null) => T | null, fallback: T, serialize: (v: T) => string) {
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
