// The server, as a Cloudflare Worker in the user's account (decided 12 Nov
// 2026, the user: a Worker rather than Expo's API routes), with the beta
// database bound as `DB`: no Cloudflare token anywhere. Deployed from
// server/worker/wrangler.jsonc. Its secrets, set on the Worker and never
// in the repo: SESSION_SECRET (random, 32+ characters), and for revoking
// Sign in with Apple when an account is deleted, APPLE_KEY_ID and
// APPLE_PRIVATE_KEY (the team's Sign in with Apple .p8).
import { handleAuth, type AuthConfig } from "../auth/handlers";
import { fromD1, type D1Like } from "../db";

export type Env = {
  DB: D1Like;
  SESSION_SECRET: string;
  APPLE_BUNDLE_ID: string;
  APPLE_TEAM_ID: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export function authConfig(env: Env): AuthConfig {
  return {
    audience: env.APPLE_BUNDLE_ID,
    sessionSecret: env.SESSION_SECRET,
    appleKey:
      env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY
        ? { teamId: env.APPLE_TEAM_ID, keyId: env.APPLE_KEY_ID, privateKeyPem: env.APPLE_PRIVATE_KEY, clientId: env.APPLE_BUNDLE_ID }
        : undefined,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/api/health" && request.method === "GET") {
      // Whether the secrets are set, never their values.
      return json(200, { ok: true, session: !!env.SESSION_SECRET, appleRevoke: !!(env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY) });
    }
    if (!env.SESSION_SECRET) return json(503, { error: "not_configured", message: "The server has no session secret yet" });
    return (await handleAuth(request, fromD1(env.DB), authConfig(env))) ?? json(404, { error: "not_found" });
  },
};
