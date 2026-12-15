// The signed-in account on iOS and Android, through Clerk.
import { useAuth, useClerk, useUser } from "@clerk/expo";

import { keptAccountPhoto, PHOTO_KEY } from "@/components/tester/photo";
import { ACCOUNT_NAME_KEY, accountUsername, keptAccountName } from "@/components/tester/profile";

import { deleteAccountOnServer } from "./api";
import { API_URL } from "./config";
import type { Account } from "./useAccount.types";

export function useAccount(): Account {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const { user } = useUser();
  const clerk = useClerk();
  const signedIn = !!isSignedIn;
  return {
    available: true,
    loaded: isLoaded,
    signedIn,
    userId: signedIn ? (userId ?? null) : null,
    getToken: () => getToken(),
    email: user?.primaryEmailAddress?.emailAddress ?? null,
    name: user?.fullName ?? null,
    accountName: signedIn ? accountUsername(user?.unsafeMetadata, user?.firstName) : null,
    keptName: signedIn ? keptAccountName(user?.unsafeMetadata) : null,
    // Kept in the account's unsafe metadata, which the app may write.
    saveAccountName: async (name: string) => {
      const u = clerk.user;
      if (!u || keptAccountName(u.unsafeMetadata) === name) return;
      await u.update({ unsafeMetadata: { ...u.unsafeMetadata, [ACCOUNT_NAME_KEY]: name } });
    },
    photo: signedIn ? keptAccountPhoto(user?.unsafeMetadata) : null,
    photoUrl: signedIn && user?.hasImage ? user.imageUrl : null,
    // Clerk's profile image (a data URL is taken as the file), and when, in
    // the unsafe metadata: the image alone could be Google's picture.
    saveAccountPhoto: async (dataUrl: string | null, at: string) => {
      const u = clerk.user;
      if (!u) return;
      await u.setProfileImage({ file: dataUrl });
      await u.update({ unsafeMetadata: { ...u.unsafeMetadata, [PHOTO_KEY]: { at, has: dataUrl !== null } } });
    },
    signOut: () => clerk.signOut(),
    // Our server deletes the Clerk user, then the account and its results;
    // without it (not configured yet), the user deletes themselves in Clerk.
    deleteAccount: async () => {
      if (API_URL) await deleteAccountOnServer(getToken);
      else await user?.delete();
      await clerk.signOut().catch(() => {});
    },
  };
}
