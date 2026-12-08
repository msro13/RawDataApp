// The pilot's photo on the device (photo.ts), as a store the screens read:
// undefined during the web's static render, null with none.
import { createStore } from "@/components/storage/store";

import { parsePhoto, photoRemoved, photoSet, photoText, type PilotPhoto } from "./photo";

export const photoStore = createStore<PilotPhoto | null>("pilot-photo.json", parsePhoto, null, photoText);

// The photo to draw in the avatar, or null for the initials.
export const usePilotPhoto = (): string | null => photoStore.use()?.uri ?? null;

export const setPilotPhoto = (uri: string) => photoStore.set(photoSet(uri));
export const removePilotPhoto = () => photoStore.set(photoRemoved());

// Reset with the profile: gone from the device, the account left as it is
// (signed in, its photo comes back, as its name does).
export const resetPilotPhoto = () => photoStore.set(null);
