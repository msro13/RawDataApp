// The tester's profile on the device (profile.ts), as a store the screens
// read: undefined during the web's static render, null before the
// onboarding, the profile after it. And whether the onboarding was skipped
// (decided 16 Nov 2026, the user: an option to skip it): the dashboard then
// opens without a profile, and the profile can be made later from Home,
// Settings or Profile.
import { createStore } from "@/components/storage/store";

import { parseProfile, type TesterProfile } from "./profile";

export const profileStore = createStore<TesterProfile | null>("tester-profile.json", parseProfile, null, (p) =>
  p ? JSON.stringify(p) : ""
);

export const useTesterProfile = profileStore.use;

export const saveProfile = (p: TesterProfile) => profileStore.set(p);

const skippedStore = createStore<boolean>(
  "onboarding-skipped.json",
  (text) => (text === null ? null : text === "1"),
  false,
  (v) => (v ? "1" : "0")
);

export const useOnboardingSkipped = skippedStore.use;

export const skipOnboarding = () => skippedStore.set(true);

// Back to the onboarding (the Task Sharing history and the setup choices stay).
export const resetProfile = () => {
  profileStore.set(null);
  skippedStore.set(false);
};
