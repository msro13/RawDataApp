// The choices being made across Setup's three steps (app/setup), shared by
// the steps while the sheet is open: read from the saved choices when Setup
// opens, saved at each Next and at Start. On the web's static render
// nothing is known (undefined), so the page and its first render agree.
import { useSyncExternalStore } from "react";

import { DEFAULT_CHOICES, type SetupChoices } from "./choices";
import { savedChoices, saveChoices } from "./saved";

let draft: SetupChoices | undefined;
const listeners = new Set<() => void>();

const get = () => (draft ??= savedChoices() ?? DEFAULT_CHOICES);
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const unknown = () => undefined;

export function useDraft(): SetupChoices | undefined {
  return useSyncExternalStore(subscribe, get, unknown);
}

export function updateDraft(patch: Partial<SetupChoices>): void {
  draft = { ...get(), ...patch };
  listeners.forEach((l) => l());
}

// Setup opens on the last saved choices.
export function resetDraft(): void {
  draft = savedChoices() ?? DEFAULT_CHOICES;
  listeners.forEach((l) => l());
}

export function commitDraft(): SetupChoices {
  const c = get();
  saveChoices(c);
  return c;
}
