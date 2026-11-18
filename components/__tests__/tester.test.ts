// The beta tester's profile (components/tester/profile.ts): the
// onboarding's checks, the saved text (old files with a PIN included), and
// the copy on the Clerk account.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cloudProfile, newProfile, parseProfile, sameProfile, seatLine, usernameProblem } from "../tester/profile";

const INPUT = { username: "  ana.pilot ", aircraft: "A320", role: "FO" } as const;

describe("the tester profile", () => {
  it("checks the username", () => {
    assert.equal(usernameProblem("ana.pilot"), null);
    assert.equal(usernameProblem(" ana_01 "), null);
    assert.match(usernameProblem("ab") ?? "", /At least 3/);
    assert.match(usernameProblem("x".repeat(21)) ?? "", /At most 20/);
    assert.match(usernameProblem("ana pilot") ?? "", /Letters/);
    const p = newProfile(INPUT, new Date("2026-11-12T20:00:00Z"));
    assert.deepEqual(p, { v: 1, username: "ana.pilot", aircraft: "A320", role: "FO", createdAt: "2026-11-12T20:00:00.000Z" });
    assert.throws(() => newProfile({ ...INPUT, username: "a" }));
  });

  it("round-trips through its saved text, and reads anything else as none", () => {
    const p = newProfile(INPUT);
    assert.deepEqual(parseProfile(JSON.stringify(p)), p);
    assert.equal(parseProfile(null), null);
    assert.equal(parseProfile(""), null);
    assert.equal(parseProfile("{not json"), null);
    assert.equal(parseProfile("null"), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, aircraft: "B737" })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, role: "Purser" })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, v: 2 })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, createdAt: "yesterday" })), null);
  });

  it("still reads a profile saved with a PIN, and drops its hash", () => {
    const old = { v: 1, username: "ana.pilot", pinSalt: "salt-1", pinHash: "ab".repeat(32), aircraft: "A350", role: "Captain", createdAt: "2026-11-12T20:00:00.000Z" };
    const p = parseProfile(JSON.stringify(old));
    assert.deepEqual(p, { v: 1, username: "ana.pilot", aircraft: "A350", role: "Captain", createdAt: "2026-11-12T20:00:00.000Z" });
  });

  it("reads the copy on the Clerk account, and tells when it differs", () => {
    const p = newProfile(INPUT);
    assert.deepEqual(cloudProfile({ tester: p, other: 1 }), p);
    assert.equal(cloudProfile({}), null);
    assert.equal(cloudProfile(undefined), null);
    assert.equal(cloudProfile({ tester: "ana.pilot" }), null);
    assert.ok(sameProfile(p, { ...p }));
    assert.ok(sameProfile(null, null));
    assert.ok(!sameProfile(p, null));
    assert.ok(!sameProfile(p, { ...p, role: "Captain" }));
  });

  it("describes the seat", () => {
    assert.equal(seatLine({ aircraft: "A350", role: "Captain" }), "A350 · Captain");
    assert.equal(seatLine({ aircraft: "None", role: "Others" }), "Not flying now · Other");
    assert.equal(seatLine({ aircraft: "Others", role: "FO" }), "Other aircraft · First Officer");
  });
});
