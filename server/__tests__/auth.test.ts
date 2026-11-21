// Accounts, the server's half (server/auth): Clerk's session token checked,
// the account made once and linked to the device's anonymous results, and
// the account deleted with its Clerk user. Clerk's keys and its Backend API
// are stand-ins made here; the database is SQLite in memory, built from
// schema.sql.
//
// Run with: npm run test:server
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { before, describe, it } from "node:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWTVerifyGetKey } from "jose";

import { fromD1, type D1Like, type Db } from "../db";
import worker, { authConfig, type Env as WorkerEnv } from "../worker/index";
import { verifyClerkToken } from "../auth/clerk";
import { handleAuth, type AuthConfig } from "../auth/handlers";

const SCHEMA = readFileSync(join(__dirname, "..", "schema.sql"), "utf8");
const ISSUER = "https://helping-basilisk-3015.clerk.accounts.dev";
const USER = "user_2abcDEF";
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

// Clerk's signing key, made here, and a stranger's.
let clerkPrivate: CryptoKey;
let clerkKeys: JWTVerifyGetKey;
let otherPrivate: CryptoKey;

before(async () => {
  const k = await generateKeyPair("RS256");
  clerkPrivate = k.privateKey;
  clerkKeys = createLocalJWKSet({ keys: [{ ...(await exportJWK(k.publicKey)), kid: "ins_1", alg: "RS256" }] });
  otherPrivate = (await generateKeyPair("RS256")).privateKey;
});

type TokenOpts = { sub?: string; iss?: string; azp?: string; key?: CryptoKey; expires?: string };
function clerkToken(o: TokenOpts = {}): Promise<string> {
  return new SignJWT({ sid: "sess_1", ...(o.azp ? { azp: o.azp } : {}) })
    .setProtectedHeader({ alg: "RS256", kid: "ins_1" })
    .setIssuer(o.iss ?? ISSUER)
    .setSubject(o.sub ?? USER)
    .setIssuedAt()
    .setExpirationTime(o.expires ?? "60s")
    .sign(o.key ?? clerkPrivate);
}

// Clerk's Backend API: the users and what was asked of it.
function fakeClerk(opts: { failDelete?: boolean } = {}) {
  const calls: { method: string; path: string; auth: string | null }[] = [];
  const fetchFn: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    calls.push({ method, path: url.pathname, auth: new Headers(init?.headers).get("authorization") });
    if (method === "DELETE") return new Response("{}", { status: opts.failDelete ? 500 : 200 });
    return Response.json({
      first_name: "Ada",
      last_name: "Pilot",
      primary_email_address_id: "idn_2",
      email_addresses: [
        { id: "idn_1", email_address: "old@example.com" },
        { id: "idn_2", email_address: "ada@example.com" },
      ],
    });
  };
  return { calls, fetchFn };
}

const config = (fetchFn?: typeof fetch, extra: Partial<AuthConfig> = {}): AuthConfig => ({
  issuer: ISSUER,
  secretKey: "sk_test_x",
  keys: clerkKeys,
  fetch: fetchFn ?? fakeClerk().fetchFn,
  ...extra,
});

const req = (method: string, path: string, token?: string, body?: unknown) =>
  new Request(`https://api.test${path}`, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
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
    CLERK_ISSUER: ISSUER,
    ...extra,
  });

  it("reports its configuration without its secrets, and refuses to serve without a Clerk instance", async () => {
    const { raw } = sqlite();
    const health = await worker.fetch(req("GET", "/api/health"), env(raw, { CLERK_ISSUER: "" }));
    assert.deepEqual(await health.json(), { ok: true, clerkIssuer: false, clerkSecret: false });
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
