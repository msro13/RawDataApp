// A landing shared with its link (23 Dec 2026): what travels, and that the
// colleague's report is the pilot's own.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { flownLanding } from "@/sim/game/flownLanding";
import { landingReport, rankingCheck } from "@/sim/game/landing";

import { decodeInvite, encodeInvite, invitation, inviteUrl, landingId, previewOf, resultOf, shareText } from "../community/invite";
import { factsMatch, packLanding, packTrack, parseFacts, reportOf, scoredToday, unpackLanding, unpackTrack, type SharedLanding } from "../community/sharedLanding";

const now = new Date("2026-12-23T12:00:00Z");
const { record, track: film } = flownLanding();
const track = JSON.parse(JSON.stringify(film)) as typeof film; // as it travels: no −0
const report = landingReport(record)!;
const g = rankingCheck(record).g!;
const invite = decodeInvite(encodeInvite(invitation({ seed: 7 }, resultOf(report.score, g, record.touchdown!), now)), now)!;
const flight = encodeInvite(invite);
const landing: SharedLanding = {
  flight,
  track,
  weather: { visibilityM: 10000 },
  aircraft: "A350",
  livery: "iberia",
  facts: { touchdown: record.touchdown!, peakG: record.peakG, spoilersOut: record.spoilersOut },
};
const id = "0123456789abcdef0123456789abcdef";

describe("a shared landing", () => {
  it("opens as it was sent: the same report, frame for frame the same film", () => {
    const back = unpackLanding(JSON.parse(packLanding(landing)), flight)!;
    assert.deepEqual(reportOf(back.facts!), report);
    assert.deepEqual(back.track, track);
    assert.equal(back.aircraft, "A350");
    assert.equal(back.livery, "iberia");
    assert.deepEqual(back.weather, landing.weather);
  });
  it("opens without its livery from an older version, or with one it does not know", () => {
    const sent = JSON.parse(packLanding(landing)) as Record<string, unknown>;
    for (const livery of [undefined, "another", { evil: true }]) {
      const back = unpackLanding({ ...sent, livery }, flight)!;
      assert.equal(back.aircraft, "A350");
      assert.ok(!("livery" in back));
    }
  });
  it("is light enough for a phone's connection", () => {
    const packed = JSON.stringify(packTrack(track)).length;
    assert.ok(packed < JSON.stringify(track).length / 2);
    assert.ok((packed / track.frames.length) * 700 < 70_000, String(packed)); // the longest film
  });
  it("is nobody else's: another flight's, or damaged, does not open", () => {
    assert.equal(unpackLanding(JSON.parse(packLanding(landing)), flight.replace(".7.", ".8.")), null);
    for (const bad of [null, {}, "x", { flight }, { ...landing, track: { columns: [], wheels: "" } }]) assert.equal(unpackLanding(bad, flight), null);
    const { columns, wheels } = packTrack(track);
    assert.equal(unpackTrack({ columns, wheels: wheels.slice(1) }), null);
  });
  it("says what the challenge in the link says", () => {
    const facts = landing.facts!;
    assert.ok(factsMatch(facts, flight, now));
    assert.equal(factsMatch({ ...facts, peakG: facts.peakG + 0.1 }, flight, now), false);
    assert.equal(factsMatch({ ...facts, touchdown: { ...facts.touchdown, centreM: facts.touchdown.centreM + 1 } }, flight, now), false);
    assert.equal(factsMatch(facts, flight, new Date("2027-03-01")), false); // expired
  });
  it("is taken with another version's score, and asks for today's", () => {
    const old = { ...invite, target: { ...invite.target, score: 100 } };
    assert.ok(report.score < 100);
    assert.ok(factsMatch(landing.facts!, encodeInvite(old), now));
    assert.deepEqual(scoredToday(old, landing.facts!), invite);
    assert.ok(decodeInvite(encodeInvite(scoredToday(old, landing.facts!)), now));
  });
  it("carries the touchdown's figures and nothing else", () => {
    const facts = parseFacts({ ...landing.facts, name: "Ada", touchdown: { ...landing.facts!.touchdown, email: "x" } })!;
    assert.deepEqual(facts, landing.facts);
    assert.equal(parseFacts({ ...landing.facts, peakG: "1.2" }), null);
    assert.equal(parseFacts(undefined), null);
  });
});

describe("its link", () => {
  it("names the landing beside the flight, and whether to open its replay", () => {
    const url = new URL(inviteUrl(invite, "Marco", { landing: id, watch: true }));
    assert.equal(url.searchParams.get("landing"), id);
    assert.equal(url.searchParams.get("view"), "replay");
    assert.equal(url.searchParams.get("flight"), flight);
    assert.equal(new URL(inviteUrl(invite, "Marco", { landing: id })).searchParams.has("view"), false);
    assert.equal(inviteUrl(invite, "Marco", { landing: null, watch: true }), inviteUrl(invite, "Marco"));
  });
  it("takes only the server's ids", () => {
    assert.equal(landingId(id), id);
    for (const bad of [undefined, "", id.toUpperCase(), id + "0", "../x", [id]]) assert.equal(landingId(bad), null);
  });
  it("says what it opens", () => {
    assert.match(shareText(invite, "Marco", { landing: id, watch: true }), /^Watch my \d\.\d\d g touchdown\n.*\nFly in your browser\. No sign-in\.\nWatch it, then fly it, from .*:\nhttps:/);
    assert.match(shareText(invite, "Marco", { landing: id }), /\nYour controls, from .*:\nhttps:/);
    assert.match(previewOf(invite, null, { landing: id }).description, /report and replay/);
    assert.match(previewOf(invite, null, { watch: true }).title, /Your controls\.$/); // no landing: nothing to watch
  });
});
