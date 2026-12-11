// Accounts, the server's half (server/auth): Clerk's session token checked,
// the account made once and linked to the device's anonymous results, and
// the account deleted with its Clerk user. Clerk's keys and its Backend API
// are stand-ins made here; the database is SQLite in memory, built from
// schema.sql.
//
// Run with: npm run test:server
//
import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import type { CryptoKey, JWTVerifyGetKey } from "jose";

import { fromD1, type Db } from "../db";
import worker, { authConfig, type Env as WorkerEnv } from "../worker/index";
import { verifyClerkToken } from "../auth/clerk";
import { handleAuth, type AuthConfig } from "../auth/handlers";
import { clerkKeys as makeClerkKeys, d1Over, DEVICE, fakeClerk, ISSUER, req, signToken, sqlite, USER, type TokenOpts } from "./fixtures";

// Clerk's signing key, made here, and a stranger's.
let clerkPrivate: CryptoKey;
let clerkKeys: JWTVerifyGetKey;
let otherPrivate: CryptoKey;

before(async () => {
  const k = await makeClerkKeys();
  clerkPrivate = k.signing;
  clerkKeys = k.keys;
  otherPrivate = k.other;
});

const clerkToken = (o: TokenOpts = {}) => signToken(clerkPrivate, o);

const config = (fetchFn?: typeof fetch, extra: Partial<AuthConfig> = {}): AuthConfig => ({
  issuer: ISSUER,
  secretKey: "sk_test_x",
  keys: clerkKeys,
  fetch: fetchFn ?? fakeClerk().fetchFn,
  ...extra,
});

async function call(db: Db, cfg: AuthConfig, r: Request) {
  const res = await handleAuth(r, db, cfg);
  assert.ok(res, "handled");
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe("Clerk's session token", () => {
  const cfg = () => config();
  it("gives the user ID of a good token", async () => {
    assert.equal(await verifyClerkToken(await clerkToken(), cfg()), USER);
  });
  it("refuses another instance's, a forged, an expired, or a web origin's token", async () => {
    const bad = [
      await clerkToken({ iss: "https://other.clerk.accounts.dev" }),
      await clerkToken({ key: otherPrivate }),
      await clerkToken({ expires: "-1m" }),
      await clerkToken({ azp: "https://evil.example" }),
      "not-a-jwt",
    ];
    for (const t of bad) await assert.rejects(verifyClerkToken(t, cfg()), { code: "invalid_session" });
  });
  it("accepts a web origin that is allowed", async () => {
    const t = await clerkToken({ azp: "https://raw-data.expo.app" });
    assert.equal(await verifyClerkToken(t, config(undefined, { authorizedParties: ["https://raw-data.expo.app"] })), USER);
  });
});

describe("linking the account", () => {
  it("makes the account once, with Clerk's primary email and name, and links the device", async () => {
    const { db, raw } = sqlite();
    const clerk = fakeClerk();
    const cfg = config(clerk.fetchFn);
    const first = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), { deviceId: DEVICE }));
    assert.equal(first.status, 200);
    assert.equal(first.body.deviceLinked, true);
    const account = first.body.account as Record<string, unknown>;
    assert.equal(account.email, "ada@example.com");
    assert.equal(account.givenName, "Ada");
    assert.equal(clerk.calls[0].path, `/v1/users/${USER}`);
    assert.equal(clerk.calls[0].auth, "Bearer sk_test_x");

    const again = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), {}));
    assert.equal((again.body.account as Record<string, unknown>).id, account.id);
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM accounts").get()?.n, 1);
  });

  it("leaves a device that belongs to another account with it", async () => {
    const { db } = sqlite();
    const cfg = config();
    await call(db, cfg, req("POST", "/api/account/link", await clerkToken({ sub: "user_other" }), { deviceId: DEVICE }));
    const mine = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), { deviceId: DEVICE }));
    assert.equal(mine.status, 200);
    assert.equal(mine.body.deviceLinked, false);
  });

  it("still makes the account when Clerk's Backend API is unreachable or not configured", async () => {
    const { db } = sqlite();
    const down: typeof fetch = async () => new Response("", { status: 503 });
    for (const cfg of [config(down), config(undefined, { secretKey: undefined })]) {
      const r = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), {}));
      assert.equal(r.status, 200);
      assert.equal((r.body.account as Record<string, unknown>).email, null);
    }
  });

  it("refuses requests without a session or with a bad body", async () => {
    const { db } = sqlite();
    const cfg = config();
    const none = await call(db, cfg, req("POST", "/api/account/link", undefined, {}));
    assert.deepEqual([none.status, none.body.error], [401, "no_session"]);
    const badDevice = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), { deviceId: "x y" }));
    assert.equal(badDevice.status, 400);
    const notObject = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), [1]));
    assert.equal(notObject.status, 400);
    const wrongMethod = await call(db, cfg, req("GET", "/api/account/link", await clerkToken()));
    assert.equal(wrongMethod.status, 405);
  });
});

describe("the signed-in account", () => {
  it("is 404 before the link and the account after", async () => {
    const { db } = sqlite();
    const cfg = config();
    const before = await call(db, cfg, req("GET", "/api/me", await clerkToken()));
    assert.deepEqual([before.status, before.body.error], [404, "no_account"]);
    await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), {}));
    const after = await call(db, cfg, req("GET", "/api/me", await clerkToken()));
    assert.equal((after.body.account as Record<string, unknown>).familyName, "Pilot");
  });
});

describe("deleting the account", () => {
  async function linked() {
    const { db, raw } = sqlite();
    await call(db, config(), req("POST", "/api/account/link", await clerkToken(), { deviceId: DEVICE }));
    raw.exec(
      `INSERT INTO quiz_results (device_id, client_id, created_at, mode, correct, total) VALUES ('${DEVICE}', 'q1', '2026-11-18T00:00:00Z', 'quiz', 8, 10)`
    );
    return { db, raw };
  }
  const count = (raw: DatabaseSync, table: string) => raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n;

  it("deletes the Clerk user, then the account, its devices and their results", async () => {
    const { db, raw } = await linked();
    const clerk = fakeClerk();
    const r = await call(db, config(clerk.fetchFn), req("DELETE", "/api/account", await clerkToken()));
    assert.deepEqual(r.body, { deleted: true });
    assert.deepEqual(clerk.calls.map((c) => `${c.method} ${c.path}`), [`DELETE /v1/users/${USER}`]);
    for (const t of ["accounts", "devices", "quiz_results"]) assert.equal(count(raw, t), 0, t);
  });

  it("deletes nothing when Clerk cannot delete the user, or without the secret key", async () => {
    const { db, raw } = await linked();
    const failed = await call(db, config(fakeClerk({ failDelete: true }).fetchFn), req("DELETE", "/api/account", await clerkToken()));
    assert.equal(failed.status, 502);
    const unconfigured = await call(db, config(undefined, { secretKey: undefined }), req("DELETE", "/api/account", await clerkToken()));
    assert.equal(unconfigured.status, 503);
    assert.equal(count(raw, "accounts"), 1);
    assert.equal(count(raw, "quiz_results"), 1);
  });
});

describe("the Worker", () => {
  const env = (raw: DatabaseSync, extra: Partial<WorkerEnv> = {}): WorkerEnv => ({
    DB: d1Over(raw),
    CLERK_ISSUER: ISSUER,
    ...extra,
  });

  it("reports its configuration without its secrets, and refuses to serve without a Clerk instance", async () => {
    const { raw } = sqlite();
    const health = await worker.fetch(req("GET", "/api/health"), env(raw, { CLERK_ISSUER: "" }));
    assert.deepEqual(await health.json(), { ok: true, clerkIssuer: false, clerkSecret: false, interviewer: false, voice: false });
    assert.equal((await worker.fetch(req("GET", "/api/me"), env(raw, { CLERK_ISSUER: "" }))).status, 503);
    assert.equal((await worker.fetch(req("GET", "/api/nothing"), env(raw))).status, 404);
    assert.equal((await worker.fetch(req("GET", "/api/me"), env(raw))).status, 401);
    assert.deepEqual(authConfig(env(raw, { CLERK_SECRET_KEY: "sk" })), { issuer: ISSUER, secretKey: "sk" });
  });

  it("links and deletes through a D1 binding", async () => {
    const { raw } = sqlite();
    const db = fromD1(d1Over(raw));
    const cfg = config();
    const link = await call(db, cfg, req("POST", "/api/account/link", await clerkToken(), { deviceId: DEVICE }));
    assert.equal(link.body.deviceLinked, true);
    const deleted = await call(db, cfg, req("DELETE", "/api/account", await clerkToken()));
    assert.equal(deleted.body.deleted, true);
    assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM devices").get()?.n, 0);
  });
});
