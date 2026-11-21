// Accounts (decided 18 Nov 2026, the user): Clerk signs people in with
// Apple or Google (the email code went on 21 Nov 2026), on iPhone and iPad
// only; Android and the web stay anonymous. Signing in is never required.
//
// The publishable key is public by design (it names the Clerk instance);
// EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY overrides it, for the production
// instance. The default is the development instance of "Raw Data Flight".
export const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "pk_test_aGVscGluZy1iYXNpbGlzay0zMDE1LmNsZXJrLmFjY291bnRzLmRldiQ";

// Our server (the Cloudflare Worker raw-data-api, server/worker), e.g.
// https://raw-data-api.<subdomain>.workers.dev. Unset, signing in still
// works; only the link to the beta database waits.
export const API_URL: string | null = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") || null;
