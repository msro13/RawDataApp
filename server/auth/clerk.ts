// Clerk, the server's half (decided 18 Nov 2026, the user: Clerk signs
// people in with Apple, Google or an email code, in place of our own Sign
// in with Apple). The app sends Clerk's short-lived session token as
// `Authorization: Bearer …`; we check it against the instance's published
// keys and read the user from Clerk's Backend API with the secret key,
// which is kept only on the Worker.
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export class AuthError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 401
  ) {
    super(message);
  }
}

export type ClerkConfig = {
  issuer: string; // the instance's Frontend API, e.g. https://helping-basilisk-3015.clerk.accounts.dev
  secretKey?: string; // sk_…, for the Backend API (the user's email and name, deletion)
  // Web origins allowed in the token's `azp`; the native app sends none.
  authorizedParties?: string[];
  keys?: JWTVerifyGetKey; // the instance's public keys (tests)
  fetch?: typeof fetch; // the Backend API (tests)
  apiBase?: string;
};

const remoteKeys = new Map<string, JWTVerifyGetKey>();
function keysOf(cfg: ClerkConfig): JWTVerifyGetKey {
  if (cfg.keys) return cfg.keys;
  let k = remoteKeys.get(cfg.issuer);
  if (!k) {
    k = createRemoteJWKSet(new URL(`${cfg.issuer.replace(/\/$/, "")}/.well-known/jwks.json`));
    remoteKeys.set(cfg.issuer, k);
  }
  return k;
}

// The Clerk user ID from a session token, or AuthError.
export async function verifyClerkToken(token: string, cfg: ClerkConfig, now?: Date): Promise<string> {
  let payload;
  try {
    ({ payload } = await jwtVerify(token, keysOf(cfg), {
      issuer: cfg.issuer.replace(/\/$/, ""),
      algorithms: ["RS256"],
      currentDate: now,
      clockTolerance: 5,
    }));
  } catch (e) {
    throw new AuthError("invalid_session", `Session rejected: ${(e as Error).message}`);
  }
  if (typeof payload.sub !== "string" || payload.sub === "") throw new AuthError("invalid_session", "Session has no user");
  if (typeof payload.azp === "string" && payload.azp !== "" && !(cfg.authorizedParties ?? []).includes(payload.azp)) {
    throw new AuthError("invalid_session", "Session was made for another origin");
  }
  return payload.sub;
}

// The Clerk user ID from a request's Authorization header.
export async function clerkUserOf(request: Request, cfg: ClerkConfig, now?: Date): Promise<string> {
  const m = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "");
  if (!m) throw new AuthError("no_session", "Sign in first");
  return verifyClerkToken(m[1], cfg, now);
}

// emailVerified: Clerk verified the address (Apple's and Google's always
// are); only a verified one may hand an earlier instance's account on.
export type ClerkUser = { email: string | null; emailVerified: boolean; givenName: string | null; familyName: string | null };

type BackendUser = {
  first_name?: string | null;
  last_name?: string | null;
  primary_email_address_id?: string | null;
  email_addresses?: { id: string; email_address: string; verification?: { status?: string } | null }[];
};

const api = (cfg: ClerkConfig, path: string, method = "GET") => {
  if (!cfg.secretKey) throw new Error("The server has no Clerk secret key");
  return (cfg.fetch ?? fetch)(`${cfg.apiBase ?? "https://api.clerk.com/v1"}${path}`, {
    method,
    headers: { authorization: `Bearer ${cfg.secretKey}` },
  });
};

export async function fetchClerkUser(cfg: ClerkConfig, userId: string): Promise<ClerkUser> {
  const res = await api(cfg, `/users/${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`Clerk user lookup failed: ${res.status}`);
  const u = (await res.json()) as BackendUser;
  const primary = u.email_addresses?.find((e) => e.id === u.primary_email_address_id) ?? u.email_addresses?.[0];
  return {
    email: primary?.email_address ?? null,
    emailVerified: primary?.verification?.status === "verified",
    givenName: u.first_name || null,
    familyName: u.last_name || null,
  };
}

// Deletes the user in Clerk; true if it is gone (already gone counts).
export async function deleteClerkUser(cfg: ClerkConfig, userId: string): Promise<boolean> {
  const res = await api(cfg, `/users/${encodeURIComponent(userId)}`, "DELETE");
  return res.ok || res.status === 404;
}
