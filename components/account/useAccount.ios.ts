// The signed-in account on iOS, through Clerk.
import { useAuth, useClerk, useUser } from "@clerk/expo";

import { deleteAccountOnServer } from "./api";
import { API_URL } from "./config";
import type { Account } from "./useAccount.types";

export function useAccount(): Account {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const { user } = useUser();
  const clerk = useClerk();
  return {
    available: true,
    loaded: isLoaded,
    signedIn: !!isSignedIn,
    userId: isSignedIn ? (userId ?? null) : null,
    getToken: () => getToken(),
    email: user?.primaryEmailAddress?.emailAddress ?? null,
    name: user?.fullName ?? null,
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
