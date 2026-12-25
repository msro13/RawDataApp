// The invitation from the report to a colleague's phone and back (21 Dec
// 2026, the plan's "Invite loop" row): who sent it, the words and the link
// card WhatsApp shows, where Runway 35 can be had, and what is counted.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countKey, countsHere, parseSeen, seenText, SEEN_MAX, firstTime } from "../community/counts";
import { installOffered, isInstallUrl, INSTALL_URL } from "../community/install";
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
  const scored = (score: number) => ({ ...invite, target: { ...invite.target, score } });
  it("dares the colleague, then gives the landing and the link", () => {
    assert.equal(shareText(invite, "Marco"),
      "Can you beat my 98/100?\nA320, 1.40 g at touchdown. 340 ft · Calm and clear.\nYour controls: " + inviteUrl(invite, "Marco"));
  });
  it("asks to match a perfect score, which cannot be beaten", () => {
    assert.equal(shareCardOf(scored(100)).title, "Can you match my perfect 100?");
  });
  it("sent back, says who won", () => {
    assert.equal(shareCardOf(invite, { replyTo: scored(87) }).title, "98 beats your 87. Your turn!");
    assert.equal(shareCardOf(invite, { replyTo: scored(98) }).title, "We tied on 98/100. Go again?");
    assert.equal(shareCardOf(scored(82), { replyTo: scored(87) }).title, "You win, 87 to 82. Rematch?");
  });
  it("opens with the share sheet's title, whose second line iOS takes without a slash", () => {
    const card = shareCardOf(invite);
    assert.ok(shareText(invite).startsWith(card.title + "\n"));
    assert.equal(card.subtitle, "1.40 g touchdown · Runway 35");
    const all = [shareCardOf(scored(100)), shareCardOf(invite, { landing: "a", watch: true }), ...[100, 98, 0].map((n) => shareCardOf(invite, { replyTo: scored(n) }))];
    for (const c of [card, ...all]) assert.ok(c.title.length <= 30 && c.subtitle.length <= 30, c.title);
  });
});

describe("the link's card", () => {
  it("leads with the landing to beat, and who flew it", () => {
    assert.equal(previewOf(invite, "Marco").title, "Marco: 98/100 · 1.40 g. Your controls.");
    assert.equal(previewOf(invite, null).title, "98/100 · 1.40 g. Your controls.");
    assert.match(previewOf(invite, null).description, /^340 ft · Calm and clear\. /);
  });
});

describe("Get Runway 35", () => {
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
