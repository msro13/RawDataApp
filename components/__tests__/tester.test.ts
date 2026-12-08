// The beta tester's profile (components/tester/profile.ts): the
// onboarding's checks, a skipped onboarding's profile, the saved text, and
// a profile saved with a PIN before 20 Nov 2026 read without it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  accountUsername,
  asksForName,
  DEFAULT_USERNAME,
  nameAfterSignIn,
  newProfile,
  parseProfile,
  profileText,
  seatLine,
  usernameFromName,
  usernameProblem,
} from "../tester/profile";
import { centreSquare, keptAccountPhoto, parsePhoto, PHOTO_KEY, photoRemoved, photoSet, photoSync, photoText } from "../tester/photo";

const INPUT = { username: "  ana.pilot ", aircraft: "A320", role: "FO" } as const;
const NOW = new Date("2026-11-20T09:00:00Z");

describe("the tester profile", () => {
  it("checks the username", () => {
    assert.equal(usernameProblem("ana.pilot"), null);
    assert.equal(usernameProblem(" ana_01 "), null);
    assert.match(usernameProblem("ab") ?? "", /At least 3/);
    assert.match(usernameProblem("x".repeat(21)) ?? "", /At most 20/);
    assert.match(usernameProblem("ana pilot") ?? "", /Letters/);
    assert.equal(usernameProblem(DEFAULT_USERNAME), null);
  });

  it("keeps the answers and no PIN", () => {
    const p = newProfile(INPUT, NOW);
    assert.deepEqual(p, { v: 1, username: "ana.pilot", aircraft: "A320", role: "FO", createdAt: "2026-11-20T09:00:00.000Z" });
    assert.ok(!/pin/i.test(profileText(p)));
    assert.throws(() => newProfile({ ...INPUT, username: "a" }));
  });

  it("takes the username from the account's first name, else Pilot", () => {
    assert.equal(usernameFromName("Miguel"), "Miguel");
    assert.equal(usernameFromName("José"), "Jose");
    assert.equal(usernameFromName("Anne-Marie"), "AnneMarie");
    assert.equal(usernameFromName("Al"), DEFAULT_USERNAME); // too short
    assert.equal(usernameFromName("李"), DEFAULT_USERNAME); // no Latin letters
    assert.equal(usernameFromName(null), DEFAULT_USERNAME);
    assert.equal(usernameFromName(""), DEFAULT_USERNAME);
    assert.equal(usernameFromName("Bartholomewmaximilian Long"), "BartholomewmaximilianLong".slice(0, 20));
    for (const n of ["Miguel", "José", "Anne-Marie", "Al", null, "Bartholomewmaximilian Long"]) assert.equal(usernameProblem(usernameFromName(n)), null, String(n));
    // Signed in after a skip: "Pilot" takes the account's name; a name the
    // tester chose stays.
    assert.equal(nameAfterSignIn(DEFAULT_USERNAME, "Miguel"), "Miguel");
    assert.equal(nameAfterSignIn(DEFAULT_USERNAME, null), DEFAULT_USERNAME);
    assert.equal(nameAfterSignIn("ana.pilot", "Ana"), "ana.pilot");
    // A profile with no answers: what Skip and Not now give.
    assert.deepEqual(newProfile({ username: usernameFromName(null), aircraft: null, role: null }, NOW), {
      v: 1,
      username: DEFAULT_USERNAME,
      aircraft: null,
      role: null,
      createdAt: NOW.toISOString(),
    });
  });

  it("round-trips through its saved text, and reads anything else as none", () => {
    for (const p of [newProfile(INPUT), newProfile({ username: DEFAULT_USERNAME, aircraft: null, role: null })]) {
      assert.deepEqual(parseProfile(profileText(p)), p);
      assert.equal(profileText(parseProfile(profileText(p))), profileText(p));
    }
    const p = newProfile(INPUT);
    assert.equal(parseProfile(null), null);
    assert.equal(parseProfile(""), null);
    assert.equal(parseProfile("{not json"), null);
    assert.equal(parseProfile("null"), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, aircraft: "B737" })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, role: "Purser" })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, v: 2 })), null);
    assert.equal(parseProfile(JSON.stringify({ ...p, username: "a" })), null);
    // A missing answer is not an unanswered one.
    const { aircraft: _aircraft, ...noAircraft } = p;
    assert.equal(parseProfile(JSON.stringify(noAircraft)), null);
    assert.equal(profileText(null), "");
  });

  it("reads a profile saved with a PIN, without it, so the store writes it again", () => {
    const saved = JSON.stringify({
      v: 1,
      username: "ana.pilot",
      pinSalt: "0a1b2c3d4e5f60718293a4b5c6d7e8f9",
      pinHash: "f".repeat(64),
      aircraft: "A320",
      role: "Captain",
      createdAt: "2026-11-12T20:00:00.000Z",
    });
    const p = parseProfile(saved);
    assert.deepEqual(p, { v: 1, username: "ana.pilot", aircraft: "A320", role: "Captain", createdAt: "2026-11-12T20:00:00.000Z" });
    // The text the store compares with: not the saved one, so it is rewritten.
    assert.notEqual(profileText(p), saved);
    assert.ok(!/pin/i.test(profileText(p)));
  });

  it("takes an account's name: the one chosen in the app, else its first name, else none", () => {
    // Kept on the account (another device chose it) wins over the first name.
    assert.equal(accountUsername({ username: "ana.pilot" }, "Ana"), "ana.pilot");
    assert.equal(accountUsername({}, "Miguel"), "Miguel");
    assert.equal(accountUsername(null, "José"), "Jose");
    // An Apple account made after the first sign-in: no name at all.
    assert.equal(accountUsername(undefined, null), null);
    assert.equal(accountUsername({ username: "x" }, null), null); // not a username
    assert.equal(accountUsername({ username: 42 }, "Al"), null);
    // Signed in still "Pilot" to an account with no name: the sheet asks;
    // a name already chosen, or an account with one, asks nothing.
    assert.equal(asksForName(DEFAULT_USERNAME, null), true);
    assert.equal(asksForName(DEFAULT_USERNAME, "Miguel"), false);
    assert.equal(asksForName("ana.pilot", null), false);
  });

  it("describes the seat, as far as it is answered", () => {
    assert.equal(seatLine({ aircraft: "A350", role: "Captain" }), "A350 · Captain");
    assert.equal(seatLine({ aircraft: "None", role: "Others" }), "Not flying now · Other");
    assert.equal(seatLine({ aircraft: "Others", role: "FO" }), "Other aircraft · First Officer");
    assert.equal(seatLine({ aircraft: "A320", role: null }), "A320");
    assert.equal(seatLine({ aircraft: null, role: "FO" }), "First Officer");
    assert.equal(seatLine({ aircraft: null, role: null }), null);
  });
});

// The pilot's photo (components/tester/photo.ts): its saved text, the
// account's record of it, and which side wins.
describe("the pilot's photo", () => {
  const JPEG = "data:image/jpeg;base64,/9j/AAAA";
  const at = (min: number) => new Date(Date.UTC(2026, 11, 8, 18, min)).toISOString();

  it("is saved and read back", () => {
    const p = photoSet(JPEG, new Date(at(0)));
    assert.deepEqual(parsePhoto(photoText(p)), p);
    const gone = photoRemoved(new Date(at(1)));
    assert.deepEqual(parsePhoto(photoText(gone)), { v: 1, uri: null, at: at(1) });
    assert.equal(parsePhoto(""), null);
    assert.equal(parsePhoto("{"), null);
    assert.equal(parsePhoto(JSON.stringify({ v: 1, uri: "https://example.com/a.jpg", at: at(0) })), null); // only a data URL
    assert.equal(parsePhoto(JSON.stringify({ v: 1, uri: JPEG, at: "yesterday" })), null);
  });

  it("reads the account's record, and nothing else", () => {
    assert.deepEqual(keptAccountPhoto({ [PHOTO_KEY]: { at: at(0), has: true }, username: "ana" }), { at: at(0), has: true });
    assert.equal(keptAccountPhoto({}), null);
    assert.equal(keptAccountPhoto(null), null);
    assert.equal(keptAccountPhoto({ [PHOTO_KEY]: { at: at(0) } }), null);
    assert.equal(keptAccountPhoto({ [PHOTO_KEY]: "yes" }), null);
  });

  it("keeps the device and the account in step, the later winning", () => {
    const here = photoSet(JPEG, new Date(at(5)));
    const removedHere = photoRemoved(new Date(at(5)));
    assert.equal(photoSync(null, null), "none");
    assert.equal(photoSync(here, null), "upload"); // chosen signed out, then signed in
    assert.equal(photoSync(here, { at: at(1), has: true }), "upload");
    assert.equal(photoSync(here, { at: at(5), has: true }), "none"); // uploaded
    assert.equal(photoSync(null, { at: at(1), has: true }), "download"); // another device's
    assert.equal(photoSync(here, { at: at(9), has: true }), "download"); // changed there since
    assert.equal(photoSync(removedHere, { at: at(1), has: true }), "remove");
    assert.equal(photoSync(removedHere, null), "none");
    assert.equal(photoSync(here, { at: at(9), has: false }), "forget"); // removed there since
    assert.equal(photoSync(null, { at: at(9), has: false }), "none");
    assert.equal(photoSync(removedHere, { at: at(9), has: false }), "none");
  });

  it("cuts a square from the middle", () => {
    assert.deepEqual(centreSquare(4032, 3024), { originX: 504, originY: 0, width: 3024, height: 3024 });
    assert.deepEqual(centreSquare(1080, 1920), { originX: 0, originY: 420, width: 1080, height: 1080 });
    assert.deepEqual(centreSquare(512, 512), { originX: 0, originY: 0, width: 512, height: 512 });
  });
});
