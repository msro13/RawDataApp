// Sign in with Apple, the server's half (server/auth): Apple's identity
// token checked, the account made once and linked to the device's
// anonymous results, our sessions, and the account deleted with Apple's
// authorisation revoked. Apple's keys and its token endpoints are stand-ins
// made here; the database is SQLite in memory, built from schema.sql.
//
// Run with: npm run test:server
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { before, beforeEach, describe, it } from "node:test";
import {
  createLocalJWKSet,
  decodeProtectedHeader,
  exportJWK,
  exportPKCS8,
  generateKeyPair,
  jwtVerify,
  SignJWT,
  type CryptoKey,
  type JWTVerifyGetKey,
} from "jose";

import { fromD1, type D1Like, type Db } from "../db";
import worker, { authConfig, type Env as WorkerEnv } from "../worker/index";
import { APPLE_ISSUER, appleClientSecret, sha256Hex, verifyAppleIdentityToken, type AppleKeyConfig } from "../auth/apple";
import { handleAuth, type AuthConfig } from "../auth/handlers";
import { issueSession, verifySession } from "../auth/session";

const SCHEMA = readFileSync(join(__dirname, "..", "schema.sql"), "utf8");
const BUNDLE = "com.msro13.flighttrain";
const SECRET = "a-test-session-secret-of-enough-length-0123456789";
const NONCE = "nonce-0123456789abcdef";
const DEVICE = "6F9619FF-8B86-D011-B42D-00C04FC964FF";

function sqlite(): { db: Db; raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON;"); // as D1
  raw.exec(SCHEMA);
  const values = (p: unknown[] = []) => p.map((v) => (v === undefined ? null : v)) as SQLInputValue[];
  const db: Db = {
    async run(sql, p) {
      return { changes: Number(raw.prepare(sql).run(...values(p)).changes) };
    },
    async first(sql, p) {
      return (raw.prepare(sql).get(...values(p)) ?? null) as never;
    },
    async all(sql, p) {
      return raw.prepare(sql).all(...values(p)) as never;
    },
  };
  return { db, raw };
}

// Apple's signing key and the team's Sign in with Apple key, made here.
let applePrivate: CryptoKey;
let appleKeys: JWTVerifyGetKey;
let otherPrivate: CryptoKey;
let teamPublic: CryptoKey;
let teamKey: AppleKeyConfig;

before(async () => {
  const apple = await generateKeyPair("RS256");
  applePrivate = apple.privateKey;
  appleKeys = createLocalJWKSet({ keys: [{ ...(await exportJWK(apple.publicKey)), kid: "apple-1", alg: "RS256" }] });
  otherPrivate = (await generateKeyPair("RS256")).privateKey;
  const team = await generateKeyPair("ES256", { extractable: true });
  teamPublic = team.publicKey;
  teamKey = { teamId: "P9325MZT5S", keyId: "SIWA123456", privateKeyPem: await exportPKCS8(team.privateKey), clientId: BUNDLE };
});

type TokenOpts = { sub?: string; aud?: string; iss?: string; nonce?: string; email?: string; key?: CryptoKey; expires?: string };
async function appleToken(o: TokenOpts = {}): Promise<string> {
  return new SignJWT({
    nonce: await sha256Hex(o.nonce ?? NONCE),
    ...(o.email ? { email: o.email, email_verified: "true", is_private_email: "true" } : {}),
  })
    .setProtectedHeader({ alg: "RS256", kid: "apple-1" })
    .setIssuer(o.iss ?? APPLE_ISSUER)
    .setAudience(o.aud ?? BUNDLE)
    .setSubject(o.sub ?? "001234.abcdef.1234")
    .setIssuedAt()
    .setExpirationTime(o.expires ?? "10m")
    .sign(o.key ?? applePrivate);
}

// Apple's token and revoke endpoints, recording what they were sent.
type Call = { url: string; form: URLSearchParams };
function fakeApple(opts: { exchangeOk?: boolean } = {}) {
  const calls: Call[] = [];
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    const form = new URLSearchParams(String(init?.body ?? ""));
    calls.push({ url: String(url), form });
    if (String(url).endsWith("/auth/token")) {
      return opts.exchangeOk === false
        ? new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 })
        : new Response(JSON.stringify({ refresh_token: `refresh-for-${form.get("code")}` }), { status: 200 });
    }
    return new Response("", { status: 200 });
  }) as typeof fetch;
  return { calls, fetchFn };
}

const config = (fetchFn: typeof fetch, extra: Partial<AuthConfig> = {}): AuthConfig => ({
  audience: BUNDLE,
  sessionSecret: SECRET,
  appleKey: teamKey,
  keys: appleKeys,
  fetch: fetchFn,
  ...extra,
});

const post = (path: string, body: unknown) =>
  new Request(`https://api.example${path}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const withSession = (method: string, path: string, session?: string) =>
  new Request(`https://api.example${path}`, { method, headers: session ? { authorization: `Bearer ${session}` } : {} });

async function call(db: Db, cfg: AuthConfig, req: Request): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await handleAuth(req, db, cfg);
  assert.ok(res, `${req.method} ${new URL(req.url).pathname} is an account endpoint`);
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe("Apple's identity token", () => {
  it("is accepted for this app and this sign-in", async () => {
    const id = await verifyAppleIdentityToken(await appleToken({ email: "x@privaterelay.appleid.com" }), {
      audience: BUNDLE,
      rawNonce: NONCE,
      keys: appleKeys,
    });
    assert.equal(id.sub, "001234.abcdef.1234");
    assert.equal(id.email, "x@privaterelay.appleid.com");
    assert.equal(id.privateEmail, true);
  });

  it("is refused for another app, another issuer, after it expires, or from another key", async () => {
    const opts = { audience: BUNDLE, rawNonce: NONCE, keys: appleKeys };
    const refused = async (token: string, extra = {}) =>
      assert.rejects(verifyAppleIdentityToken(token, { ...opts, ...extra }), (e: { code?: string }) => e.code === "invalid_token");
    await refused(await appleToken({ aud: "com.someone.else" }));
    await refused(await appleToken({ iss: "https://evil.example" }));
    await refused(await appleToken(), { now: new Date(Date.now() + 3600_000) });
    await refused(await appleToken({ key: otherPrivate }));
  });

  it("is refused for another sign-in's nonce", async () => {
    await assert.rejects(
      verifyAppleIdentityToken(await appleToken({ nonce: "some-other-nonce-0123" }), { audience: BUNDLE, rawNonce: NONCE, keys: appleKeys }),
      (e: { code?: string }) => e.code === "invalid_nonce"
    );
  });
});

describe("the client secret for Apple's token endpoints", () => {
  it("is signed with the team's key, for this app", async () => {
    const secret = await appleClientSecret(teamKey);
    assert.deepEqual(decodeProtectedHeader(secret), { alg: "ES256", kid: "SIWA123456" });
    const { payload } = await jwtVerify(secret, teamPublic, { issuer: "P9325MZT5S", audience: APPLE_ISSUER, subject: BUNDLE });
    assert.ok((payload.exp ?? 0) - (payload.iat ?? 0) <= 300);
  });
});

describe("our session", () => {
  it("round-trips, and is refused when altered or signed with another secret", async () => {
    const token = await issueSession(SECRET, { accountId: "acc-1", deviceId: DEVICE });
    assert.deepEqual(await verifySession(SECRET, token), { accountId: "acc-1", deviceId: DEVICE });
    await assert.rejects(verifySession(SECRET, token.slice(0, -2) + "xx"), (e: { code?: string }) => e.code === "invalid_session");
    await assert.rejects(verifySession(SECRET.replace("a", "b"), token), (e: { code?: string }) => e.code === "invalid_session");
    await assert.rejects(issueSession("too short", { accountId: "a", deviceId: null }));
  });
});

describe("signing in with Apple", () => {
  let db: Db;
  let raw: DatabaseSync;
  beforeEach(() => {
    ({ db, raw } = sqlite());
    // The device was anonymous until now, with a result of its own.
    raw.exec(`INSERT INTO devices (id, platform, first_seen, last_seen) VALUES ('${DEVICE}', 'ios', '2026-11-01T00:00:00Z', '2026-11-01T00:00:00Z')`);
    raw.exec(
      `INSERT INTO quiz_results (device_id, client_id, created_at, mode, correct, total) VALUES ('${DEVICE}', 'q1', '2026-11-01T00:00:00Z', 'quiz', 8, 10)`
    );
  });

  it("makes the account once, keeps the first sign-in's name, and links the device", async () => {
    const apple = fakeApple();
    const cfg = config(apple.fetchFn);
    const first = await call(
      db,
      cfg,
      post("/api/auth/apple", {
        identityToken: await appleToken({ email: "pilot@privaterelay.appleid.com" }),
        rawNonce: NONCE,
        authorizationCode: "code-1",
        deviceId: DEVICE,
        givenName: "Ana",
        familyName: "Pilot",
      })
    );
    assert.equal(first.status, 200);
    assert.equal(first.body.deviceLinked, true);
    const account = first.body.account as { id: string; givenName: string; email: string };
    assert.equal(account.givenName, "Ana");
    assert.equal(account.email, "pilot@privaterelay.appleid.com");

    // The code went to Apple with our client secret, for a refresh token.
    assert.equal(apple.calls.length, 1);
    assert.match(apple.calls[0].url, /\/auth\/token$/);
    assert.equal(apple.calls[0].form.get("code"), "code-1");
    assert.equal(apple.calls[0].form.get("client_id"), BUNDLE);
    const stored = raw.prepare("SELECT apple_refresh_token, account_id FROM accounts, devices WHERE devices.id = ?").get(DEVICE);
    assert.deepEqual({ ...stored }, { apple_refresh_token: "refresh-for-code-1", account_id: account.id });

    // Again later, from a reinstall: no name this time, the same account.
    const again = await call(db, cfg, post("/api/auth/apple", { identityToken: await appleToken(), rawNonce: NONCE }));
    assert.equal(again.status, 200);
    assert.equal((again.body.account as { id: string }).id, account.id);
    assert.equal((again.body.account as { givenName: string }).givenName, "Ana");
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM accounts").get()?.n, 1);

    // The session names the account.
    const me = await call(db, cfg, withSession("GET", "/api/me", first.body.session as string));
    assert.equal(me.status, 200);
    assert.equal((me.body.account as { id: string }).id, account.id);
  });

  it("signs in even when Apple will not trade the code", async () => {
    const res = await call(
      db,
      config(fakeApple({ exchangeOk: false }).fetchFn),
      post("/api/auth/apple", { identityToken: await appleToken(), rawNonce: NONCE, authorizationCode: "stale" })
    );
    assert.equal(res.status, 200);
    assert.equal(raw.prepare("SELECT apple_refresh_token FROM accounts").get()?.apple_refresh_token, null);
  });

  it("leaves a device that already belongs to another account where it is", async () => {
    const cfg = config(fakeApple().fetchFn);
    await call(db, cfg, post("/api/auth/apple", { identityToken: await appleToken({ sub: "first.user" }), rawNonce: NONCE, deviceId: DEVICE }));
    const second = await call(
      db,
      cfg,
      post("/api/auth/apple", { identityToken: await appleToken({ sub: "second.user" }), rawNonce: NONCE, deviceId: DEVICE })
    );
    assert.equal(second.status, 200);
    assert.equal(second.body.deviceLinked, false);
    const owner = raw.prepare("SELECT apple_sub FROM accounts JOIN devices ON devices.account_id = accounts.id WHERE devices.id = ?").get(DEVICE);
    assert.equal(owner?.apple_sub, "first.user");
  });

  it("refuses a forged token and makes no account", async () => {
    const res = await call(db, config(fakeApple().fetchFn), post("/api/auth/apple", { identityToken: await appleToken({ key: otherPrivate }), rawNonce: NONCE }));
    assert.equal(res.status, 401);
    assert.equal(res.body.error, "invalid_token");
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM accounts").get()?.n, 0);
  });

  it("refuses malformed requests", async () => {
    const cfg = config(fakeApple().fetchFn);
    const token = await appleToken();
    for (const body of [
      "not json",
      "[1, 2]",
      {},
      { identityToken: token },
      { identityToken: token, rawNonce: "short" },
      { identityToken: token, rawNonce: NONCE, deviceId: "not a device; DROP TABLE" },
      { identityToken: token, rawNonce: NONCE, givenName: "x".repeat(101) },
      { identityToken: 42, rawNonce: NONCE },
    ]) {
      const res = await call(db, cfg, post("/api/auth/apple", body));
      assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60));
      assert.equal(res.body.error, "bad_request");
    }
    assert.equal((await call(db, cfg, withSession("GET", "/api/auth/apple"))).status, 405);
    assert.equal(await handleAuth(withSession("GET", "/api/elsewhere"), db, cfg), null);
    const noSession = await call(db, cfg, withSession("GET", "/api/me"));
    assert.equal(noSession.status, 401);
    assert.equal(noSession.body.error, "no_session");
  });
});

// A D1 binding's shape over SQLite, for the Worker and fromD1.
function d1Over(raw: DatabaseSync): D1Like {
  return {
    prepare(sql: string) {
      let values: SQLInputValue[] = [];
      const stmt = {
        bind(...v: unknown[]) {
          values = v as SQLInputValue[];
          return stmt;
        },
        async run() {
          return { meta: { changes: Number(raw.prepare(sql).run(...values).changes) } };
        },
        async first<T>() {
          return (raw.prepare(sql).get(...values) ?? null) as T | null;
        },
        async all<T>() {
          return { results: raw.prepare(sql).all(...values) as T[] };
        },
      };
      return stmt;
    },
  };
}

describe("the Worker", () => {
  const env = (raw: DatabaseSync, extra: Partial<WorkerEnv> = {}): WorkerEnv => ({
    DB: d1Over(raw),
    SESSION_SECRET: SECRET,
    APPLE_BUNDLE_ID: BUNDLE,
    APPLE_TEAM_ID: "P9325MZT5S",
    ...extra,
  });

  it("reports its configuration without its secrets, and refuses to serve without a session secret", async () => {
    const { raw } = sqlite();
    const health = await worker.fetch(withSession("GET", "/api/health"), env(raw, { SESSION_SECRET: "" }));
    assert.deepEqual(await health.json(), { ok: true, session: false, appleRevoke: false });
    assert.equal((await worker.fetch(withSession("GET", "/api/me"), env(raw, { SESSION_SECRET: "" }))).status, 503);
    assert.equal((await worker.fetch(withSession("GET", "/api/nothing"), env(raw))).status, 404);
    assert.equal((await worker.fetch(withSession("GET", "/api/me"), env(raw))).status, 401);
    const withKey = authConfig(env(raw, { APPLE_KEY_ID: "K", APPLE_PRIVATE_KEY: "pem" }));
    assert.deepEqual(withKey.appleKey, { teamId: "P9325MZT5S", keyId: "K", privateKeyPem: "pem", clientId: BUNDLE });
    assert.equal(authConfig(env(raw)).appleKey, undefined);
  });

  it("signs in and deletes through a D1 binding", async () => {
    const { raw } = sqlite();
    const db = fromD1(d1Over(raw));
    const cfg = config(fakeApple().fetchFn);
    const signIn = await call(db, cfg, post("/api/auth/apple", { identityToken: await appleToken(), rawNonce: NONCE, deviceId: DEVICE }));
    assert.equal(signIn.status, 200);
    assert.equal(signIn.body.deviceLinked, true);
    const deleted = await call(db, cfg, withSession("DELETE", "/api/account", signIn.body.session as string));
    assert.equal(deleted.body.deleted, true);
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM devices").get()?.n, 0);
  });
});

describe("deleting the account", () => {
  it("revokes Apple's authorisation and deletes the account, its devices and their results", async () => {
    const { db, raw } = sqlite();
    const apple = fakeApple();
    const cfg = config(apple.fetchFn);
    const signIn = await call(
      db,
      cfg,
      post("/api/auth/apple", { identityToken: await appleToken(), rawNonce: NONCE, authorizationCode: "code-9", deviceId: DEVICE })
    );
    raw.exec(
      `INSERT INTO quiz_results (device_id, client_id, created_at, mode, correct, total) VALUES ('${DEVICE}', 'q2', '2026-11-12T00:00:00Z', 'practice', 5, 6)`
    );
    const session = signIn.body.session as string;

    const res = await call(db, cfg, withSession("DELETE", "/api/account", session));
    assert.deepEqual(res.body, { deleted: true, appleRevoked: true });
    const revoke = apple.calls.find((c) => c.url.endsWith("/auth/revoke"));
    assert.ok(revoke, "Apple's revoke endpoint was called");
    assert.equal(revoke.form.get("token"), "refresh-for-code-9");
    assert.equal(revoke.form.get("token_type_hint"), "refresh_token");
    for (const table of ["accounts", "devices", "quiz_results"]) {
      assert.equal(raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n, 0, table);
    }

    // The session outlives the account, but no longer opens it.
    const me = await call(db, cfg, withSession("GET", "/api/me", session));
    assert.equal(me.status, 401);
    assert.equal(me.body.error, "account_gone");
    assert.deepEqual((await call(db, cfg, withSession("DELETE", "/api/account", session))).body, { deleted: true, appleRevoked: false });
  });

  it("still deletes the data when there is no Apple key to revoke with", async () => {
    const { db, raw } = sqlite();
    const cfg = config(fakeApple().fetchFn, { appleKey: undefined });
    const signIn = await call(db, cfg, post("/api/auth/apple", { identityToken: await appleToken(), rawNonce: NONCE, authorizationCode: "c" }));
    const res = await call(db, cfg, withSession("DELETE", "/api/account", signIn.body.session as string));
    assert.deepEqual(res.body, { deleted: true, appleRevoked: false });
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM accounts").get()?.n, 0);
  });
});
