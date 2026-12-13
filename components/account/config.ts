// Accounts (decided 18 Nov 2026, the user): Clerk signs people in with
// Apple or Google (the email code went on 21 Nov 2026), on iPhone and iPad
// only; Android and the web stay anonymous. Signing in is never required.
//
// The publishable key is public by design (it names the Clerk instance);
// EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY overrides it. Since 13 Dec 2026 (the
// App Store release) it is the production instance of "Raw Data Flight",
// its Frontend API at clerk.runway35.com (the key is "pk_live_" and that
// host with a "$", in base64 without padding: check it against the key the
// Clerk dashboard shows). Before, the development instance,
// helping-basilisk-3015.clerk.accounts.dev
// (pk_test_aGVscGluZy1iYXNpbGlzay0zMDE1LmNsZXJrLmFjY291bnRzLmRldiQ), whose
// users the server hands their accounts on to at their first sign-in on
// production (server/auth/handlers.ts, adoptEarlierAccount). The server
// takes only the instance in server/worker/wrangler.jsonc's CLERK_ISSUER:
// the two must name the same one.
export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "pk_live_Y2xlcmsucnVud2F5MzUuY29tJA";

// Our server (the Cloudflare Worker raw-data-api, server/worker), live on
// workers.dev since 21 Nov 2026; its address is public, as the publishable
// key is. Builds before 28 Nov 2026 had none, so their Ranking said it
// opened soon and signing in saved nothing (28 Nov 2026, the user: "the
// ranking is still not working"). EXPO_PUBLIC_API_URL overrides it; set
// empty, the app works without the server.
export const DEFAULT_API_URL = "https://raw-data-api.raw-data-flight.workers.dev";
export const API_URL: string | null = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/$/, "") || null;
