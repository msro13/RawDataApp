// The settings on the device (settings.ts), as a store the screens read:
// undefined during the web's static render, the settings after it. Before
// anything is saved the sensitivity is the one the approach setup kept
// (it was chosen there, then in Profile, until the Settings tab).
import { savedChoices } from "@/components/flightgame/setup/saved";
import { createStore } from "@/components/storage/store";

import { DEFAULT_SETTINGS, parseSettings, serializeSettings, type Settings } from "./settings";

const legacySens = () => savedChoices()?.sens ?? DEFAULT_SETTINGS.sens;

export const settingsStore = createStore<Settings>(
  "settings.json",
  (text) => parseSettings(text, legacySens()) ?? { ...DEFAULT_SETTINGS, sens: legacySens() },
  DEFAULT_SETTINGS,
  serializeSettings
);

export const useSettings = settingsStore.use;

export const saveSettings = (patch: Partial<Settings>) => settingsStore.set({ ...settingsStore.get(), ...patch });
