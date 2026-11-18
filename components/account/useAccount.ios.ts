// The tester's account on iOS, from Clerk (AccountProvider.ios.tsx).
import { useAuth, useClerk, useUser } from "@clerk/expo";
import { useMemo } from "react";

import { ANONYMOUS, CLERK_KEY, type Account } from "./account.types";

function useClerkAccount(): Account {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const clerk = useClerk();
  return useMemo(
    () => ({
      available: true,
      loaded: isLoaded,
      signedIn: !!isSignedIn,
      email: user?.primaryEmailAddress?.emailAddress ?? null,
      name: user?.fullName || null,
      signOut: () => clerk.signOut(),
      deleteAccount: async () => {
        if (!user) return;
        await user.delete(); // Clerk then ends the session
      },
    }),
    [isLoaded, isSignedIn, user, clerk]
  );
}

// Without a key the build has no ClerkProvider: anonymous, as on Android.
export const useAccount: () => Account = CLERK_KEY ? useClerkAccount : () => ANONYMOUS;
