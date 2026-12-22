// Whether the pilot's invitations say who sent them (21 Dec 2026, the user:
// the invite loop): yes until they turn it off on the sharing sheet. Kept
// on the device.
import { createStore } from "@/components/storage/store";

export const nameShownStore = createStore<boolean>("invite-name.json", (t) => (t === null ? null : t !== "off"), true, (on) => (on ? "on" : "off"));
