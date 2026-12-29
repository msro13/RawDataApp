// The invitation from the report to a colleague's phone and back (21 Dec
// 2026, the plan's "Invite loop" row): who sent it, the words and the link
// card WhatsApp shows, where Runway 35 can be had, and what is counted.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countKey, countsHere, parseSeen, seenText, SEEN_MAX, firstTime } from "../community/counts";
import { installDestination, installOffered, isInstallUrl, INSTALL_URL } from "../community/install";
import { decodeInvite, invitation, inviteUrl, previewOf, senderName, shareCardOf, shareText } from "../community/invite";

const now = new Date("2026-12-21T12:00:00Z");
const invite = invitation({ seed: 7 }, { score: 98, g: 1.4, centre: 0, distance: 420 }, now);

describe("who sent it", () => {
  it("goes beside the flight in the link, which older apps still open", () => {
    const url = new URL(inviteUrl(invite, "Marco"));
    assert.equal(url.searchParams.get("from"), "Marco");
    assert.deepEqual(decodeInvite(url.searchParams.get("flight"), now), invite);
  });
  it("is left out without a name", () => {
    assert.equal(new URL(inviteUrl(invite)).searchParams.has("from"), false);
    assert.equal(new URL(inviteUrl(invite, null)).searchParams.has("from"), false);
  });
  it("is a username the app allows, never the default one", () => {
    assert.equal(senderName("Marco"), "Marco");
    assert.equal(senderName(" ada.l-1_ "), "ada.l-1_");
    for (const bad of [undefined, null, "", "Al", "Pilot", "a".repeat(21), "Marco!", "<b>Eve</b>", "see x.com now", ["Marco"], 7]) {
      assert.equal(senderName(bad), null, String(bad));
    }
  });
});

describe("the message", () => {
  const flown = (g: number) => ({ ...invite, target: { ...invite.target, g } });
  it("opens with the touchdown, then the runway's figures, the score and the link", () => {
    assert.equal(shareText(flown(1.12), "Marco", { thresholdFt: 52 }),
      "1.12 g touchdown, good luck beating that\n52 ft over the threshold, touchdown 420 m past it. Score 98/100.\n" +
      "Fly in your browser. No sign-in.\nYour controls, from 340 ft · Calm and clear:\n" + inviteUrl(flown(1.12), "Marco"));
  });
  it("without the height gives the landing distance alone", () => {
    assert.match(shareText(invite), /\nTouchdown 420 m past the threshold\. Score 98\/100\.\n/);
    assert.equal(shareCardOf(invite).subtitle, "Touchdown at 420 m");
  });
  it("does not boast of a firm one", () => {
    assert.equal(shareCardOf(flown(1.6)).title, "1.60 g. Good luck beating that");
    assert.equal(shareCardOf(flown(1.61)).title, "1.61 g. Can you go softer?");
  });
  it("sent back, sets one touchdown against the other", () => {
    const softer = { ...invite, target: { ...invite.target, g: 1.12, score: 80 } };
    assert.match(shareText(softer, null, { replyTo: invite }), /Score 80\/100 vs your 98\/100\./);
    assert.equal(shareCardOf(flown(1.12), { replyTo: flown(1.24) }).title, "1.12 g to your 1.24. Your turn");
    assert.equal(shareCardOf(flown(1.24), { replyTo: flown(1.12) }).title, "1.24 g to your 1.12. Rematch?");
    assert.equal(shareCardOf(flown(1.12), { replyTo: flown(1.12) }).title, "1.12 g each. Go again?");
  });
  it("fits the share sheet's first line, and its second has no slash, which iOS would cut at", () => {
    const watch = { landing: "a", watch: true };
    for (const card of [shareCardOf(invite), shareCardOf(invite, watch), shareCardOf(flown(1.9)), ...[1.2, 1.4, 1.5].map((g) => shareCardOf(invite, { replyTo: flown(g) }))]) {
      assert.ok(card.title.length <= 30, card.title);
    }
    assert.equal(shareCardOf(invite, { thresholdFt: 52 }).subtitle, "Threshold 52 ft · touchdown 420 m");
  });
});

describe("the link's card", () => {
  it("leads with the landing to beat, and who flew it", () => {
    assert.equal(previewOf(invite, "Marco").title, "Marco: 1.40 g · 98/100. Your controls.");
    assert.equal(previewOf(invite, null).title, "1.40 g · 98/100. Your controls.");
    assert.match(previewOf(invite, null).description, /^Touchdown at 420 m\. 340 ft · Calm and clear\. /);
  });
});

describe("Get Runway 35", () => {
  it("keeps TestFlight until the listing is explicitly live and changes both labels with the URL", () => {
    for (const flag of [undefined, "0", "true"]) {
      const before = installDestination(flag);
      assert.match(before.url, /^https:\/\/testflight\.apple\.com\//);
      // Nothing the app says calls it a beta (29 Dec 2026, the user).
      assert.doesNotMatch(before.link + before.detail, /TestFlight|beta/i);
    }
    const live = installDestination("1");
    assert.equal(live.url, "https://apps.apple.com/app/id6832934485");
    assert.match(live.link, /App Store/);
    assert.match(live.detail, /App Store/);
  });
  it("takes only Apple's addresses", () => {
    assert.ok(isInstallUrl("https://testflight.apple.com/join/AbCd1234"));
    assert.ok(isInstallUrl("https://apps.apple.com/app/id6832934485"));
    for (const bad of ["", "http://testflight.apple.com/join/AbCd1234", "https://testflight.apple.com.evil.com/join/a", "https://testflight.apple.com/", "https://example.com"]) {
      assert.equal(isInstallUrl(bad), false, bad);
    }
    assert.ok(isInstallUrl(INSTALL_URL));
  });
  it("shows on the web only, off Android, and only once there is an address", () => {
    const url = "https://testflight.apple.com/join/AbCd1234";
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)";
    assert.ok(installOffered({ os: "web", agent: iphone, url }));
    assert.ok(installOffered({ os: "web", agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", url })); // an iPad says this too
    assert.equal(installOffered({ os: "web", agent: "Mozilla/5.0 (Linux; Android 16; Pixel 10)", url }), false);
    assert.equal(installOffered({ os: "ios", agent: "", url }), false);
    assert.equal(installOffered({ os: "web", agent: iphone, url: "" }), false);
  });
});

describe("what is counted", () => {
  it("counts a link opened or flown once on a device, however often it is retried", () => {
    const opened = countKey("opened", "1.abc")!;
    const seen = firstTime([], opened)!;
    assert.equal(firstTime(seen, opened), null);
    assert.ok(firstTime(seen, countKey("flown", "1.abc")!));
    assert.ok(firstTime(seen, countKey("opened", "1.xyz")!));
  });
  it("counts every invitation sent, and the pilots who sent one once each", () => {
    assert.equal(countKey("sent", "1.abc"), null);
    assert.equal(countKey("sender"), "sender");
  });
  it("remembers a pilot who sent one however many links follow", () => {
    let seen = firstTime([], "sender")!;
    for (let n = 0; n < SEEN_MAX * 2; n++) seen = firstTime(seen, countKey("opened", String(n))!)!;
    assert.equal(seen.length, SEEN_MAX);
    assert.equal(firstTime(seen, "sender"), null);
  });
  it("reads back what it kept, and nothing from a damaged file", () => {
    assert.deepEqual(parseSeen(seenText(["sender", "opened:1"])), ["sender", "opened:1"]);
    for (const bad of [null, "", "{", "7", '{"v":1}', '{"v":1,"seen":[1,null]}']) assert.deepEqual(parseSeen(bad), []);
  });
  it("leaves out development, previews and local copies of the site", () => {
    assert.ok(countsHere({ dev: false }));
    assert.ok(countsHere({ dev: false, host: "runway35.com" }));
    assert.equal(countsHere({ dev: true }), false);
    assert.equal(countsHere({ dev: false, host: "x-rawdataapp.example.workers.dev" }), false);
    assert.equal(countsHere({ dev: false, host: "localhost:8081" }), false);
  });
});
