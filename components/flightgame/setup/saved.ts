// The setup's choices on the device (choices.ts says what they are), so the
// next approach starts from the last one: read once, then kept with what is
// saved since.
import { parseChoices, serializeChoices, type SetupChoices } from "./choices";
import { readSaved, writeSaved } from "./store";

let cache: SetupChoices | null | undefined;

// The saved choices, or null when there are none (first launch).
export function savedChoices(): SetupChoices | null {
  if (cache === undefined) cache = parseChoices(readSaved());
  return cache;
}

export function saveChoices(c: SetupChoices): void {
  cache = c;
  writeSaved(serializeChoices(c));
}
