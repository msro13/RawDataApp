// A logged approach flown again (the Approach tab's log, its debrief
// page): its setup with the tester's stick sensitivity, saved as the last
// approach, so Setup and Home's card start from it as from any other.
import { DEFAULT_CHOICES, startParams, type SetupChoices } from "@/components/flightgame/setup/choices";
import { savedChoices, saveChoices } from "@/components/flightgame/setup/saved";

import type { LoggedSetup } from "./log";

export function flyAgainParams(setup: LoggedSetup) {
  const choices: SetupChoices = { ...setup, sens: (savedChoices() ?? DEFAULT_CHOICES).sens };
  saveChoices(choices);
  return startParams(choices);
}
