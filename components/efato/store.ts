// The practice's choices and the flights flown, on the device.
import { createStore } from "@/components/storage/store";
import type { EfatoWorld } from "@/sim/efato/game";
import type { EfatoScore } from "@/sim/efato/score";

import { parseSetup, SETUP_DEFAULT, type EfatoSetup } from "./choices";
import { entryOf, parseEfatoHistory, withEntry, type EfatoEntry } from "./history";

export const efatoSetupStore = createStore<EfatoSetup>("efato-setup.json", parseSetup, SETUP_DEFAULT, JSON.stringify);
export const efatoHistoryStore = createStore<EfatoEntry[]>("efato-history.json", parseEfatoHistory, [], JSON.stringify);

export const noteEfato = (w: EfatoWorld, score: EfatoScore) => efatoHistoryStore.set(withEntry(efatoHistoryStore.get(), entryOf(w, score)));
