// The site's shared links open the installed app (23 Dec 2026): the app,
// the site and the links the app writes must agree.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { APP_ID, appLink, appLinkOffered, ASSOCIATION_PATH, association, SHARED } from "../community/appLinks";
import { encodeInvite, invitation, inviteUrl, webOrigin } from "../community/invite";

const ROOT = join(__dirname, "..", "..");
const { expo } = JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8"));

describe("a shared link opens the app", () => {
  it("the app claims the site the links are on, and the site names the app", () => {
    assert.deepEqual(expo.ios.associatedDomains, ["applinks:" + new URL(webOrigin).host]);
    assert.equal(APP_ID.split(".").slice(1).join("."), expo.ios.bundleIdentifier);
    assert.deepEqual(association().applinks.details[0].appIDs, [APP_ID]);
    assert.ok(readFileSync(join(ROOT, "wrangler.jsonc"), "utf8").includes(`"${ASSOCIATION_PATH}"`), "the site's Worker answers it");
  });
  it("every shared page is one the app has", () => {
    for (const { path } of SHARED) assert.ok(existsSync(join(ROOT, "app" + path + ".tsx")), path);
  });
  it("offers the same page by the app's scheme, and only a shared one", () => {
    const url = new URL(inviteUrl(invitation({ seed: 7 }, { score: 98, g: 1.4, centre: 0, distance: 420 }), "Marco"));
    assert.equal(appLink(url.pathname, url.search), expo.scheme + "://duel" + url.search);
    assert.equal(appLink("/replays/", "?id=ab"), "flighttrain://replays?id=ab");
    assert.ok(url.search.includes(encodeInvite(invitation({ seed: 7 }, { score: 98, g: 1.4, centre: 0, distance: 420 }))));
    for (const [path, search] of [["/duel", ""], ["/replays", ""], ["/", "?flight=1"], ["/privacy", ""]]) assert.equal(appLink(path, search), null);
  });
  it("on an iPhone or an iPad only", () => {
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
    assert.ok(appLinkOffered({ os: "web", agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)", touches: 5 }));
    assert.ok(appLinkOffered({ os: "web", agent: mac, touches: 5 })); // an iPad
    assert.equal(appLinkOffered({ os: "web", agent: mac, touches: 0 }), false);
    assert.equal(appLinkOffered({ os: "web", agent: "Mozilla/5.0 (Linux; Android 16; Pixel 10)", touches: 5 }), false);
    assert.equal(appLinkOffered({ os: "ios", agent: "", touches: 5 }), false);
  });
});
