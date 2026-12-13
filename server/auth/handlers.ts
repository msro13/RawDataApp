// The account endpoints, as fetch handlers (a Request in, a Response out),
// so they run as a Cloudflare Worker or as Expo Router API routes. Clerk
// signs people in (Apple, Google or an email code; decided 18 Nov 2026);
// every call carries Clerk's session token:
//
//   POST   /api/account/link  makes our account for the Clerk user the first
//                             time, and links this device's anonymous
//                             results to it
//   GET    /api/me            the signed-in account
//   DELETE /api/account       deletes the user in Clerk, then the account,
//                             its devices and their results (App Review
//                             guideline 5.1.1(v))
//
// Signing in is optional: everyone starts anonymous, by device; an account
// keeps the progress across reinstalls and devices. iOS only, so far.
import type { Db } from "../db";
import { BadRequest, failure, json, readJson, text } from "../http";
import { AuthError, clerkUserOf, deleteClerkUser, fetchClerkUser, type ClerkConfig } from "./clerk";

export type AuthConfig = ClerkConfig & { now?: () => Date };

export type AccountView = {
  id: string;
  email: string | null;
  givenName: string | null;
  familyName: string | null;
  createdAt: string;
};

const DEVICE_ID = /^[A-Za-z0-9-]{1,128}$/;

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

// Which instance a user belongs to: its issuer, without the final slash.
const issuerOf = (cfg: ClerkConfig) => cfg.issuer.replace(/\/$/, "");

// The move to Clerk's production instance (13 Dec 2026, for the App Store):
// the same person is a new Clerk user there, with a new ID, so their account
// (its devices, results, rankings and interviews) would be left behind with
// the development instance's ID. At their first sign-in on the new instance,
// the account another instance made for the same verified email is theirs:
// it takes the new ID, once (it then belongs to this instance and is never
// handed on again). Only when exactly one such account exists; accounts made
// before `clerk_issuer` (all on the development instance) have none.
export async function adoptEarlierAccount(db: Db, cfg: ClerkConfig, userId: string, email: string): Promise<boolean> {
  const issuer = issuerOf(cfg);
  if (await db.first("SELECT id FROM accounts WHERE clerk_user_id = ?", [userId])) return false;
  const earlier = await db.all<{ id: string }>(
    "SELECT id FROM accounts WHERE lower(email) = lower(?) AND (clerk_issuer IS NULL OR clerk_issuer <> ?)",
    [email, issuer]
  );
  if (earlier.length !== 1) return false;
  try {
    const r = await db.run(
      "UPDATE accounts SET clerk_user_id = ?, clerk_issuer = ? WHERE id = ? AND (clerk_issuer IS NULL OR clerk_issuer <> ?)",
      [userId, issuer, earlier[0].id, issuer]
    );
    return r.changes === 1;
  } catch {
    return false; // a first link at the same moment made a new account for this user: it stays
  }
}

// The Clerk user's account, made the first time (the ranking makes it too,
// should the link at sign-in have failed), or an earlier instance's taken
// over (adoptEarlierAccount).
export async function ensureAccount(db: Db, cfg: AuthConfig, userId: string): Promise<AccountRow> {
  const now = (cfg.now?.() ?? new Date()).toISOString();
  // Best effort: without the secret key, or if Clerk is slow, the account
  // is made without its email and name, and gets them at the next link.
  const user = cfg.secretKey ? await fetchClerkUser(cfg, userId).catch(() => null) : null;
  if (user?.email && user.emailVerified) await adoptEarlierAccount(db, cfg, userId, user.email);

  // One statement, so two first links at once still make one account.
  await db.run(
    `INSERT INTO accounts (id, clerk_user_id, clerk_issuer, email, given_name, family_name, created_at, last_sign_in)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (clerk_user_id) DO UPDATE SET
       clerk_issuer = excluded.clerk_issuer,
       last_sign_in = excluded.last_sign_in,
       email = COALESCE(excluded.email, accounts.email),
       given_name = COALESCE(excluded.given_name, accounts.given_name),
       family_name = COALESCE(excluded.family_name, accounts.family_name)`,
    [crypto.randomUUID(), userId, issuerOf(cfg), user?.email ?? null, user?.givenName ?? null, user?.familyName ?? null, now, now]
  );
  const account = await db.first<AccountRow>(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE clerk_user_id = ?`, [userId]);
  if (!account) throw new Error("The account was not saved");
  return account;
}

async function linkAccount(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const userId = await clerkUserOf(request, cfg, cfg.now?.());
  const body = await readJson(request);
  const deviceId = text(body.deviceId, "deviceId", 128);
  if (deviceId !== null && !DEVICE_ID.test(deviceId)) throw new BadRequest("deviceId is not a device ID");
  const account = await ensureAccount(db, cfg, userId);
  const now = (cfg.now?.() ?? new Date()).toISOString();

  // This device's results join the account, unless the device already
  // belongs to another one (someone else signed in on it before): those
  // stay with their account.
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
  return json(200, { account: view(account), deviceLinked });
}

async function me(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const userId = await clerkUserOf(request, cfg, cfg.now?.());
  const account = await db.first<AccountRow>(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE clerk_user_id = ?`, [userId]);
  if (!account) throw new AuthError("no_account", "This user has no account yet: link it first", 404);
  return json(200, { account: view(account) });
}

async function deleteAccount(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const userId = await clerkUserOf(request, cfg, cfg.now?.());
  // Clerk first: if it cannot delete the user, nothing is deleted and the
  // app asks to try again, so no sign-in outlives its data unseen.
  if (!cfg.secretKey) return failure(503, "not_configured", "The server cannot delete accounts yet");
  const gone = await deleteClerkUser(cfg, userId).catch(() => false);
  if (!gone) return failure(502, "clerk_failed", "The account could not be deleted; try again");
  await db.run("DELETE FROM accounts WHERE clerk_user_id = ?", [userId]); // its devices, their results and its ranking follow
  return json(200, { deleted: true });
}

const ROUTES: Record<string, Partial<Record<string, typeof me>>> = {
  "/api/account/link": { POST: linkAccount },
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
