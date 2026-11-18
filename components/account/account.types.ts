// The tester's account as the screens see it, the same shape on every
// platform (useAccount.ts and its iOS twin), so no screen branches on the
// platform. Accounts are Clerk's and iOS only (decided 18 Nov 2026, the
// user): Android and the web stay anonymous, with no Clerk code in their
// bundles, and `available` is false there.
export type Account = {
  available: boolean; // false: Android and the web, or no Clerk key in this build
  loaded: boolean; // Clerk has read the keychain
  signedIn: boolean;
  email: string | null;
  name: string | null;
  signOut(): Promise<void>;
  // Deletes the Clerk user (App Review 5.1.1(v)); the device keeps its own
  // profile and history, as an anonymous tester.
  deleteAccount(): Promise<void>;
};

export const ANONYMOUS: Account = {
  available: false,
  loaded: true,
  signedIn: false,
  email: null,
  name: null,
  signOut: async () => {},
  deleteAccount: async () => {},
};

// The publishable key, inlined by Metro from .env (public by design).
export const CLERK_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
