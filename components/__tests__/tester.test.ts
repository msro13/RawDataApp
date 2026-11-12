// The beta tester's profile (components/tester/profile.ts): the
// onboarding's checks, the PIN's salted hash, and the saved text.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { checkPin, hashPin, isPin, newProfile, parseProfile, seatLine, usernameProblem } from "../tester/profile";

const INPUT = { username: "  ana.pilot ", pin: "0420", aircraft: "A320", role: "FO" } as const;

describe("the tester profile", () => {
  it("checks the username and the PIN", () => {
    assert.equal(usernameProblem("ana.pilot"), null);
    assert.equal(usernameProblem(" ana_01 "), null);
    assert.match(usernameProblem("ab") ?? "", /At least 3/);
    assert.match(usernameProblem("x".repeat(21)) ?? "", /At most 20/);
    assert.match(usernameProblem("ana pilot") ?? "", /Letters/);
    assert.ok(isPin("0420"));
    for (const bad of ["042", "04201", "04a0", " 042", ""]) assert.ok(!isPin(bad), bad);
  });

  it("keeps a salted hash of the PIN, never the PIN", () => {
    const p = newProfile(INPUT, new Date("2026-11-12T20:00:00Z"), "salt-1");
    assert.equal(p.username, "ana.pilot");
    assert.equal(p.pinHash, hashPin("salt-1", "0420"));
    assert.ok(!JSON.stringify(p).includes("0420"));
    assert.ok(checkPin(p, "0420"));
    assert.ok(!checkPin(p, "0421"));
    // Another salt, another hash for the same PIN.
    assert.notEqual(newProfile(INPUT).pinHash, newProfile(INPUT).pinHash);
    assert.throws(() => newProfile({ ...INPUT, pin: "42" }));
    assert.throws(() => newProfile({ ...INPUT, username: "a" }));
  });

  it("round-trips through its saved text, and reads anything else as none", () => {
    const p = newProfile(INPUT);
    assert.deepEqual(parseProfile(JSON.stringify(p)), p);
    assert.equal(parseProfile(null), null);
    assert.equal(parseProfile(""), null);
    assert.equal(parseProfile("{not json"), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, aircraft: "B737" })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, role: "Purser" })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, v: 2 })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, pinHash: "0420" })), null);
  });

  it("describes the seat", () => {
    assert.equal(seatLine({ aircraft: "A350", role: "Captain" }), "A350 · Captain");
    assert.equal(seatLine({ aircraft: "None", role: "Others" }), "Not flying now · Other");
    assert.equal(seatLine({ aircraft: "Others", role: "FO" }), "Other aircraft · First Officer");
  });
});
