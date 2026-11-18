// The tester's account on iPhone and iPad (decided 18 Nov 2026, the user):
// Clerk, with Apple, Google and email codes, and nothing of ours on a
// server. Signing in is optional: everyone starts anonymous and the app
// works the same without an account. Android and the web get
// AccountProvider.tsx, which provides nothing, so Clerk stays out of their
// bundles.
//
// Clerk's session lives in the keychain (its expo-secure-store token
// cache). A signed-in tester's profile (username, aircraft, seat) is kept
// in the Clerk user's metadata too: the device's copy wins while there is
// one, and an empty device (a reinstall, another iPhone) gets the
// account's back. Practice, quiz and flight history stay on the device.
import { ClerkProvider, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import type React from "react";
import { useEffect } from "react";

import { CLOUD_KEY, cloudProfile, sameProfile } from "@/components/tester/profile";
import { saveProfile, useTesterProfile } from "@/components/tester/store";

import { CLERK_KEY } from "./account.types";

export default function AccountProvider({ children }: { children: React.ReactNode }) {
  // A build without the key runs anonymous, as Android does.
  if (!CLERK_KEY) return children;
  return (
    <ClerkProvider publishableKey={CLERK_KEY} tokenCache={tokenCache}>
      <ProfileSync />
      {children}
    </ClerkProvider>
  );
}

// The profile between the device and the account.
function ProfileSync() {
  const { isLoaded, user } = useUser();
  const local = useTesterProfile();
  useEffect(() => {
    if (!isLoaded || !user || local === undefined) return;
    const cloud = cloudProfile(user.unsafeMetadata);
    if (local === null) {
      if (cloud) saveProfile(cloud); // the onboarding then gives way to Home
    } else if (!sameProfile(local, cloud)) {
      user
        .update({ unsafeMetadata: { ...user.unsafeMetadata, [CLOUD_KEY]: local } })
        .catch((e: Error) => console.warn("account: the profile was not saved to the account:", e.message));
    }
  }, [isLoaded, user, local]);
  return null;
}
