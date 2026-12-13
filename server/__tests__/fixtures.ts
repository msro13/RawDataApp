// What the server's tests share: the database as SQLite in memory, built
// from schema.sql (as D1 sees it too), and Clerk's keys and Backend API as
// stand-ins made here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWTVerifyGetKey } from "jose";

import type { D1Like, Db } from "../db";

const SCHEMA = readFileSync(join(__dirname, "..", "schema.sql"), "utf8");
export const ISSUER = "https://helping-basilisk-3015.clerk.accounts.dev";
export const USER = "user_2abcDEF";
export const DEVICE = "6F9619FF-8B86-D011-B42D-00C04FC964FF";

export function sqlite(): { db: Db; raw: DatabaseSync } {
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

// A D1 binding's shape over SQLite, for the Worker and fromD1.
export function d1Over(raw: DatabaseSync): D1Like {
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

// Clerk's signing key, made here, and a stranger's.
export type ClerkKeys = { keys: JWTVerifyGetKey; signing: CryptoKey; other: CryptoKey };
export async function clerkKeys(): Promise<ClerkKeys> {
  const k = await generateKeyPair("RS256");
  return {
    signing: k.privateKey,
    keys: createLocalJWKSet({ keys: [{ ...(await exportJWK(k.publicKey)), kid: "ins_1", alg: "RS256" }] }),
    other: (await generateKeyPair("RS256")).privateKey,
  };
}

export type TokenOpts = { sub?: string; iss?: string; azp?: string; key?: CryptoKey; expires?: string };
export function signToken(signing: CryptoKey, o: TokenOpts = {}): Promise<string> {
  return new SignJWT({ sid: "sess_1", ...(o.azp ? { azp: o.azp } : {}) })
    .setProtectedHeader({ alg: "RS256", kid: "ins_1" })
    .setIssuer(o.iss ?? ISSUER)
    .setSubject(o.sub ?? USER)
    .setIssuedAt()
    .setExpirationTime(o.expires ?? "60s")
    .sign(o.key ?? signing);
}

// Clerk's Backend API: the users and what was asked of it.
// opts.email and opts.verified: the primary address (ada@example.com,
// verified, by default).
export function fakeClerk(opts: { failDelete?: boolean; email?: string; verified?: boolean } = {}) {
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
        {
          id: "idn_2",
          email_address: opts.email ?? "ada@example.com",
          verification: { status: opts.verified === false ? "unverified" : "verified" },
        },
      ],
    });
  };
  return { calls, fetchFn };
}

export const req = (method: string, path: string, token?: string, body?: unknown) =>
  new Request(`https://api.test${path}`, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
