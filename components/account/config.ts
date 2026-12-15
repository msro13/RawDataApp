// Accounts (decided 18 Nov 2026, the user): Clerk signs people in with
// Apple or Google (the email code went on 21 Nov 2026), on iPhone and iPad,
// and on Android since 15 Dec 2026 (the user: Android as the iPhone); the
// web stays anonymous. Signing in is never required.
//
// The publishable key is public by design (it names the Clerk instance);
// EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY overrides it, for the production
// instance. The default is the development instance of "Raw Data Flight".
export const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "pk_test_aGVscGluZy1iYXNpbGlzay0zMDE1LmNsZXJrLmFjY291bnRzLmRldiQ";

// Our server (the Cloudflare Worker raw-data-api, server/worker), live on
// workers.dev since 21 Nov 2026; its address is public, as the publishable
// key is. Builds before 28 Nov 2026 had none, so their Ranking said it
// opened soon and signing in saved nothing (28 Nov 2026, the user: "the
// ranking is still not working"). EXPO_PUBLIC_API_URL overrides it; set
// empty, the app works without the server.
export const DEFAULT_API_URL = "https://raw-data-api.raw-data-flight.workers.dev";
export const API_URL: string | null = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/$/, "") || null;
