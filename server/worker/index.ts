// The server, as a Cloudflare Worker in the user's account (decided 12 Nov
// 2026, the user: a Worker rather than Expo's API routes), with the beta
// database bound as `DB`: no Cloudflare token anywhere. Deployed from
// server/worker/wrangler.jsonc. People sign in through Clerk (decided 18
// Nov 2026); the Worker checks Clerk's session tokens against the
// instance's public keys (CLERK_ISSUER, a var). Its one secret, set on the
// Worker and never in the repo: CLERK_SECRET_KEY (sk_…, Clerk's Backend
// API: the user's email and name, and deleting the user). The Challenge's
// ranking is server/ranking. The command upgrade interview (server/interview,
// 10 Dec 2026) needs a second secret, ANTHROPIC_API_KEY (Claude, for the
// fleet manager); without it the interviewer answers that it is not open.
// INTERVIEW_DAILY_TURNS, a var, may change each pilot's daily turns (a live
// interview's coach counts too). A third
// secret, ELEVENLABS_API_KEY (11 Dec 2026), gives the fleet manager a voice;
// without it the interview is in writing only. ELEVENLABS_VOICE_ID and
// INTERVIEW_DAILY_VOICE_CHARS, vars, may change the voice and each pilot's
// daily characters. INTERVIEW_GUEST_KEY (11 Dec 2026), a secret too, lets a
// development build interview without signing in; delete it to end that.
import { handleAuth, type AuthConfig } from "../auth/handlers";
import { fromD1, type D1Like } from "../db";
import { handleInterview } from "../interview/handlers";
import { handleRanking } from "../ranking/handlers";
import { handleCommunity } from "../ranking/community";
import { handleDaily } from "../ranking/daily";
import { handleInvites } from "../ranking/invites";
import { handleLandings } from "../ranking/landings";

export type Env = {
  DB: D1Like;
  CLERK_ISSUER: string;
  CLERK_SECRET_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  INTERVIEW_DAILY_TURNS?: string;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_VOICE_ID?: string;
  INTERVIEW_DAILY_VOICE_CHARS?: string;
  INTERVIEW_GUEST_KEY?: string;
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export function authConfig(env: Env): AuthConfig {
  return { issuer: env.CLERK_ISSUER, secretKey: env.CLERK_SECRET_KEY || undefined };
}

// A var that is a count, or nothing.
const count = (v: string | undefined) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/api/health" && request.method === "GET") {
      // Whether the settings are there, never their values.
      return json(200, {
        ok: true,
        clerkIssuer: !!env.CLERK_ISSUER,
        clerkSecret: !!env.CLERK_SECRET_KEY,
        interviewer: !!env.ANTHROPIC_API_KEY,
        voice: !!env.ELEVENLABS_API_KEY,
      });
    }
    if (!env.CLERK_ISSUER) return json(503, { error: "not_configured", message: "The server has no Clerk instance yet" });
    const db = fromD1(env.DB);
    const cfg = authConfig(env);
    const interview = {
      ...cfg,
      apiKey: env.ANTHROPIC_API_KEY || undefined,
      dailyTurns: count(env.INTERVIEW_DAILY_TURNS),
      voiceKey: env.ELEVENLABS_API_KEY || undefined,
      voiceId: env.ELEVENLABS_VOICE_ID || undefined,
      dailyVoiceChars: count(env.INTERVIEW_DAILY_VOICE_CHARS),
      guestKey: env.INTERVIEW_GUEST_KEY || undefined,
    };
    return (
      (await handleInvites(request, db)) ??
      (await handleLandings(request, db)) ??
      (await handleCommunity(request, db, cfg)) ??
      (await handleRanking(request, db, cfg)) ??
      (await handleDaily(request, db, cfg)) ??
      (await handleInterview(request, db, interview)) ??
      (await handleAuth(request, db, cfg)) ??
      json(404, { error: "not_found" })
    );
  },
};
