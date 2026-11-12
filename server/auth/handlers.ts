// The account endpoints, as fetch handlers (a Request in, a Response out),
// so they run as a Cloudflare Worker or as Expo Router API routes:
//
//   POST   /api/auth/apple  sign in with Apple's identity token: creates the
//                           account the first time, links this device's
//                           anonymous results to it, returns our session
//   GET    /api/me          the signed-in account
//   DELETE /api/account     deletes the account, its devices and their
//                           results, and revokes the Sign in with Apple
//                           authorisation (App Review guideline 5.1.1(v))
//
// Signing in is optional: everyone starts anonymous, by device; an account
// keeps the progress across reinstalls and devices. iOS only, so far.
import type { JWTVerifyGetKey } from "jose";

import type { Db } from "../db";
import { AuthError, exchangeAppleCode, revokeAppleToken, verifyAppleIdentityToken, type AppleKeyConfig } from "./apple";
import { issueSession, sessionOf } from "./session";

export type AuthConfig = {
  audience: string; // the app's bundle ID: Apple's tokens must be for it
  sessionSecret: string;
  // The team's Sign in with Apple key. Without it, sign-in works but keeps
  // no refresh token, so deleting an account cannot revoke Apple's side.
  appleKey?: AppleKeyConfig;
  keys?: JWTVerifyGetKey; // Apple's public keys (tests)
  fetch?: typeof fetch; // Apple's token endpoints (tests)
  now?: () => Date;
};

export type AccountView = {
  id: string;
  email: string | null;
  givenName: string | null;
  familyName: string | null;
  createdAt: string;
};

const MAX_BODY = 16 * 1024;
const DEVICE_ID = /^[A-Za-z0-9-]{1,128}$/;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const failure = (status: number, code: string, message: string) => json(status, { error: code, message });

class BadRequest extends Error {}

function text(v: unknown, field: string, max: number, required: true): string;
function text(v: unknown, field: string, max: number, required?: false): string | null;
function text(v: unknown, field: string, max: number, required = false): string | null {
  if (v === undefined || v === null || v === "") {
    if (required) throw new BadRequest(`${field} is required`);
    return null;
  }
  if (typeof v !== "string" || v.length > max) throw new BadRequest(`${field} must be text of at most ${max} characters`);
  return v.trim() || null;
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new BadRequest("The request is too large");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new BadRequest("The request is not JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new BadRequest("The request must be a JSON object");
  return body as Record<string, unknown>;
}

type AccountRow = {
  id: string;
  email: string | null;
  given_name: string | null;
  family_name: string | null;
  created_at: string;
};
const view = (r: AccountRow): AccountView => ({
  id: r.id,
  email: r.email,
  givenName: r.given_name,
  familyName: r.family_name,
  createdAt: r.created_at,
});
const ACCOUNT_COLUMNS = "id, email, given_name, family_name, created_at";

async function signInWithApple(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const body = await readJson(request);
  const identityToken = text(body.identityToken, "identityToken", 8192, true);
  const rawNonce = text(body.rawNonce, "rawNonce", 128, true);
  if (rawNonce.length < 16) throw new BadRequest("rawNonce is too short");
  const code = text(body.authorizationCode, "authorizationCode", 1024);
  const deviceId = text(body.deviceId, "deviceId", 128);
  if (deviceId !== null && !DEVICE_ID.test(deviceId)) throw new BadRequest("deviceId is not a device ID");
  // Apple gives the name (and the email in the credential) only at the
  // first sign-in; the app passes them on.
  const givenName = text(body.givenName, "givenName", 100);
  const familyName = text(body.familyName, "familyName", 100);
  const bodyEmail = text(body.email, "email", 254);

  const now = (cfg.now?.() ?? new Date()).toISOString();
  const apple = await verifyAppleIdentityToken(identityToken, { audience: cfg.audience, rawNonce, keys: cfg.keys });
  // Best effort: a failed exchange costs only the revocation at deletion.
  const refreshToken =
    code && cfg.appleKey ? await exchangeAppleCode(cfg.appleKey, code, cfg.fetch).catch(() => null) : null;

  // One statement, so two first sign-ins at once still make one account.
  await db.run(
    `INSERT INTO accounts (id, apple_sub, email, given_name, family_name, apple_refresh_token, created_at, last_sign_in)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (apple_sub) DO UPDATE SET
       last_sign_in = excluded.last_sign_in,
       email = COALESCE(excluded.email, accounts.email),
       given_name = COALESCE(accounts.given_name, excluded.given_name),
       family_name = COALESCE(accounts.family_name, excluded.family_name),
       apple_refresh_token = COALESCE(excluded.apple_refresh_token, accounts.apple_refresh_token)`,
    [crypto.randomUUID(), apple.sub, apple.email ?? bodyEmail, givenName, familyName, refreshToken, now, now]
  );
  const account = await db.first<AccountRow>(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE apple_sub = ?`, [apple.sub]);
  if (!account) throw new Error("The account was not saved");

  // This device's results join the account, unless the device already
  // belongs to another one (another Apple ID signed in on it before):
  // those stay with their account.
  let deviceLinked = false;
  if (deviceId) {
    await db.run(
      `INSERT INTO devices (id, account_id, platform, first_seen, last_seen) VALUES (?, ?, 'ios', ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         account_id = COALESCE(devices.account_id, excluded.account_id),
         last_seen = excluded.last_seen`,
      [deviceId, account.id, now, now]
    );
    const device = await db.first<{ account_id: string | null }>("SELECT account_id FROM devices WHERE id = ?", [deviceId]);
    deviceLinked = device?.account_id === account.id;
  }

  const session = await issueSession(cfg.sessionSecret, { accountId: account.id, deviceId: deviceLinked ? deviceId : null });
  return json(200, { session, account: view(account), deviceLinked });
}

async function me(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const s = await sessionOf(request, cfg.sessionSecret, cfg.now?.());
  const account = await db.first<AccountRow>(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE id = ?`, [s.accountId]);
  if (!account) throw new AuthError("account_gone", "This account was deleted");
  return json(200, { account: view(account) });
}

async function deleteAccount(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const s = await sessionOf(request, cfg.sessionSecret, cfg.now?.());
  const account = await db.first<{ apple_refresh_token: string | null }>(
    "SELECT apple_refresh_token FROM accounts WHERE id = ?",
    [s.accountId]
  );
  if (!account) return json(200, { deleted: true, appleRevoked: false }); // already gone
  // Apple first, while we still hold its token; the data goes either way.
  const appleRevoked =
    account.apple_refresh_token && cfg.appleKey
      ? await revokeAppleToken(cfg.appleKey, account.apple_refresh_token, cfg.fetch).catch(() => false)
      : false;
  await db.run("DELETE FROM accounts WHERE id = ?", [s.accountId]); // its devices and their results follow
  return json(200, { deleted: true, appleRevoked });
}

const ROUTES: Record<string, Partial<Record<string, typeof me>>> = {
  "/api/auth/apple": { POST: signInWithApple },
  "/api/me": { GET: me },
  "/api/account": { DELETE: deleteAccount },
};

// The account endpoints' response, or null for any other path.
export async function handleAuth(request: Request, db: Db, cfg: AuthConfig): Promise<Response | null> {
  const route = ROUTES[new URL(request.url).pathname];
  if (!route) return null;
  const handler = route[request.method];
  if (!handler) return failure(405, "method_not_allowed", `Use ${Object.keys(route).join(" or ")}`);
  try {
    return await handler(request, db, cfg);
  } catch (e) {
    if (e instanceof BadRequest) return failure(400, "bad_request", e.message);
    if (e instanceof AuthError) return failure(e.status, e.code, e.message);
    console.error("auth:", (e as Error).message); // never the tokens
    return failure(500, "server_error", "Something went wrong");
  }
}
