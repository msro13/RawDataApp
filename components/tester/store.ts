// The tester's profile on the device (profile.ts), as a store the screens
// read: undefined during the web's static render, null before the
// onboarding, the profile after it.
import { createStore } from "@/components/storage/store";

import { parseProfile, type TesterProfile } from "./profile";

export const profileStore = createStore<TesterProfile | null>("tester-profile.json", parseProfile, null, (p) =>
  p ? JSON.stringify(p) : ""
);

export const useTesterProfile = profileStore.use;

export const saveProfile = (p: TesterProfile) => profileStore.set(p);

// Back to the onboarding (the Task Sharing history and the setup choices stay).
export const resetProfile = () => profileStore.set(null);
