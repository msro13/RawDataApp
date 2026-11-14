// Our own session, given to the app after it signs in with Apple: a JWT
// signed with the server's secret (HS256), naming our account ID and the
// device it was given to. The app keeps it in the keychain
// (expo-secure-store) and sends it as `Authorization: Bearer …`. Signing
// out is the app forgetting it; a deleted account's sessions fail because
// the account is gone.
import { jwtVerify, SignJWT } from "jose";

import { AuthError } from "./apple";

const SESSION_ISSUER = "raw-data-flight";
export const SESSION_TTL_S = 365 * 24 * 3600;

export type Session = { accountId: string; deviceId: string | null };

const keyOf = (secret: string) => {
  if (secret.length < 32) throw new Error("The session secret must be at least 32 characters");
  return new TextEncoder().encode(secret);
};

export async function issueSession(secret: string, s: Session, now = new Date()): Promise<string> {
  const iat = Math.floor(now.getTime() / 1000);
  return new SignJWT(s.deviceId ? { did: s.deviceId } : {})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(SESSION_ISSUER)
    .setSubject(s.accountId)
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_TTL_S)
    .sign(keyOf(secret));
}

export async function verifySession(secret: string, token: string, now?: Date): Promise<Session> {
  try {
    const { payload } = await jwtVerify(token, keyOf(secret), {
      issuer: SESSION_ISSUER,
      algorithms: ["HS256"],
      currentDate: now,
    });
    if (typeof payload.sub !== "string") throw new Error("no subject");
    return { accountId: payload.sub, deviceId: typeof payload.did === "string" ? payload.did : null };
  } catch (e) {
    throw new AuthError("invalid_session", `Session rejected: ${(e as Error).message}`);
  }
}

// The session from a request's Authorization header.
export async function sessionOf(request: Request, secret: string, now?: Date): Promise<Session> {
  const m = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "");
  if (!m) throw new AuthError("no_session", "Sign in first");
  return verifySession(secret, m[1], now);
}
