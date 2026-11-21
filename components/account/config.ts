// Accounts (decided 18 Nov 2026, the user): Clerk signs people in with
// Apple or Google (the email code went on 21 Nov 2026), on iPhone and iPad
// only; Android and the web stay anonymous. Signing in is never required.
//
// The publishable key is public by design (it names the Clerk instance);
// EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY overrides it, for the production
// instance. The default is the development instance of "Raw Data Flight".
export const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "pk_test_aGVscGluZy1iYXNpbGlzay0zMDE1LmNsZXJrLmFjY291bnRzLmRldiQ";

// Our server: the Cloudflare Worker raw-data-api (server/worker), deployed
// on 21 Nov 2026 at the account's workers.dev subdomain, raw-data-flight.
// EXPO_PUBLIC_API_URL overrides it; set empty, the app has no server:
// signing in still works, the link to the beta database and the ranking
// wait.
export const SERVER_URL = "https://raw-data-api.raw-data-flight.workers.dev";
export const API_URL: string | null = (process.env.EXPO_PUBLIC_API_URL ?? SERVER_URL).replace(/\/$/, "") || null;
