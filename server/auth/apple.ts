// Sign in with Apple, the server's half.
//
// The app signs in with Apple's native sheet (expo-apple-authentication)
// and sends us the identity token Apple gave it: a JWT signed by Apple
// (RS256) naming the user (`sub`, the same for all of this team's apps,
// across reinstalls and devices), the app it was issued for (`aud`, the
// bundle ID) and the nonce the app asked for. We check all of it against
// Apple's published keys before believing a word.
//
// The nonce: the app makes a random one, gives Apple its SHA-256 (hex) and
// sends us the raw value; a token captured on its way to us is useless
// without the raw nonce.
//
// Deleting an account must also revoke the user's Sign in with Apple
// authorisation (App Review guideline 5.1.1(v)): at sign-in we trade the
// one-time authorisation code for a refresh token and keep it; at deletion
// we hand it back to Apple's revoke endpoint. Both calls authenticate with
// a client secret, a short JWT signed with the team's Sign in with Apple
// key (a .p8 from Apple Developer → Keys), which lives only on the server.
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT, type JWTVerifyGetKey } from "jose";

export const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_KEYS_URL = "https://appleid.apple.com/auth/keys";
const APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";
const APPLE_REVOKE_URL = "https://appleid.apple.com/auth/revoke";
const CLOCK_TOLERANCE_S = 60;
const CLIENT_SECRET_TTL_S = 300; // Apple allows up to six months; ours is made per call

let appleKeys: JWTVerifyGetKey | undefined;
// Apple's public keys, fetched once and cached (jose refreshes them when an
// unknown key ID shows up).
export function appleKeySet(): JWTVerifyGetKey {
  appleKeys ??= createRemoteJWKSet(new URL(APPLE_KEYS_URL));
  return appleKeys;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type AppleIdentity = {
  sub: string;
  email: string | null;
  emailVerified: boolean;
  privateEmail: boolean; // Apple's relay address ("Hide My Email")
};

export class AuthError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 401
  ) {
    super(message);
  }
}

// Apple sends these booleans as true/false or "true"/"false".
const truthy = (v: unknown) => v === true || v === "true";

export async function verifyAppleIdentityToken(
  token: string,
  opts: { audience: string; rawNonce: string; keys?: JWTVerifyGetKey; now?: Date }
): Promise<AppleIdentity> {
  let payload;
  try {
    ({ payload } = await jwtVerify(token, opts.keys ?? appleKeySet(), {
      issuer: APPLE_ISSUER,
      audience: opts.audience,
      algorithms: ["RS256"],
      clockTolerance: CLOCK_TOLERANCE_S,
      currentDate: opts.now,
    }));
  } catch (e) {
    throw new AuthError("invalid_token", `Apple identity token rejected: ${(e as Error).message}`);
  }
  if (typeof payload.sub !== "string" || payload.sub === "") {
    throw new AuthError("invalid_token", "Apple identity token has no subject");
  }
  if (payload.nonce !== (await sha256Hex(opts.rawNonce))) {
    throw new AuthError("invalid_nonce", "Apple identity token was not made for this sign-in");
  }
  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email : null,
    emailVerified: truthy(payload.email_verified),
    privateEmail: truthy(payload.is_private_email),
  };
}

// The team's Sign in with Apple key, for the code exchange and revocation.
export type AppleKeyConfig = {
  teamId: string;
  keyId: string;
  privateKeyPem: string; // the .p8 file's contents
  clientId: string; // the bundle ID
};

export async function appleClientSecret(cfg: AppleKeyConfig, now = new Date()): Promise<string> {
  const key = await importPKCS8(cfg.privateKeyPem, "ES256");
  const iat = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: cfg.keyId })
    .setIssuer(cfg.teamId)
    .setSubject(cfg.clientId)
    .setAudience(APPLE_ISSUER)
    .setIssuedAt(iat)
    .setExpirationTime(iat + CLIENT_SECRET_TTL_S)
    .sign(key);
}

type Fetch = typeof fetch;

async function postForm(fetchFn: Fetch, url: string, form: Record<string, string>): Promise<Response> {
  return fetchFn(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form).toString(),
  });
}

// The one-time authorisation code from the sign-in, traded for a refresh
// token (null when Apple refuses: the sign-in still stands).
export async function exchangeAppleCode(cfg: AppleKeyConfig, code: string, fetchFn: Fetch = fetch): Promise<string | null> {
  const res = await postForm(fetchFn, APPLE_TOKEN_URL, {
    client_id: cfg.clientId,
    client_secret: await appleClientSecret(cfg),
    code,
    grant_type: "authorization_code",
  });
  if (!res.ok) return null;
  const body = (await res.json().catch(() => null)) as { refresh_token?: unknown } | null;
  return typeof body?.refresh_token === "string" ? body.refresh_token : null;
}

// Hands the refresh token back to Apple: the app no longer appears under
// the user's "Sign in with Apple" apps. True when Apple accepted it.
export async function revokeAppleToken(cfg: AppleKeyConfig, refreshToken: string, fetchFn: Fetch = fetch): Promise<boolean> {
  const res = await postForm(fetchFn, APPLE_REVOKE_URL, {
    client_id: cfg.clientId,
    client_secret: await appleClientSecret(cfg),
    token: refreshToken,
    token_type_hint: "refresh_token",
  });
  return res.ok;
}
