// The tester's profile on the device (profile.ts), as a store the screens
// read: undefined during the web's static render, null before the
// onboarding, the profile after it.
import { createStore } from "@/components/storage/store";
import { writeText } from "@/components/storage/textStore";

import { nameAfterSignIn, parseProfile, profileText, type TesterProfile } from "./profile";

const NAME = "tester-profile.json";

// Read once. A profile saved in another form (one with a PIN's salt and
// hash, before 20 Nov 2026) is written again as it now reads, so the hash
// leaves the device.
function read(text: string | null): TesterProfile | null {
  const p = parseProfile(text);
  if (p && text !== profileText(p)) writeText(NAME, profileText(p));
  return p;
}

export const profileStore = createStore<TesterProfile | null>(NAME, read, null, profileText);

export const useTesterProfile = profileStore.use;

export const saveProfile = (p: TesterProfile) => profileStore.set(p);

// Back to the onboarding (the Task Sharing history and the setup choices stay).
export const resetProfile = () => profileStore.set(null);

// Signed in after the onboarding: the default username takes the
// account's first name (profile.ts, nameAfterSignIn).
export function adoptAccountName(firstName: string | null) {
  const p = profileStore.get();
  if (!p) return;
  const username = nameAfterSignIn(p.username, firstName);
  if (username !== p.username) profileStore.set({ ...p, username });
}
