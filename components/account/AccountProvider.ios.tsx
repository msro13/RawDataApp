// Clerk around the app, on iOS only (the plain AccountProvider.tsx keeps
// Clerk out of the Android and web bundles). The session stays in the
// keychain (expo-secure-store).
import React from "react";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

import { CLERK_PUBLISHABLE_KEY } from "./config";

export default function AccountProvider({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
      {children}
    </ClerkProvider>
  );
}
