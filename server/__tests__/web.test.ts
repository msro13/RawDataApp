// The site's Worker (server/web): a shared link's card in its page's head.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { encodeInvite, invitation } from "../../components/community/invite";
import web, { withPreview } from "../web";

const PAGE =
  '<head><title>Runway 35</title><meta name="description" content="Old &amp; plain."/><meta property="og:title" content="Runway 35"/>' +
  '<meta property="og:description" content="Old &amp; plain."/><meta property="og:image" content="https://runway35.com/share-card.jpg"/></head><body>Runway 35</body>';
const flight = encodeInvite(invitation({ seed: 7 }, { score: 98, g: 1.4, centre: 0, distance: 420 }));

function site() {
  const asked: Request[] = [];
  const ASSETS = {
    async fetch(r: Request) {
      asked.push(r);
      return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", etag: '"abc"', "x-kept": "1" } });
    },
  };
  return { asked, get: (path: string, init?: RequestInit) => web.fetch(new Request("https://runway35.com" + path, init), { ASSETS }) };
}

describe("a shared link's card", () => {
  it("shows the landing and who flew it, the page otherwise the same", async () => {
    const r = await site().get("/duel?flight=" + flight + "&from=Marco");
    const html = await r.text();
    assert.ok(html.includes('<meta property="og:title" content="Marco: 1.40 g · 98/100. Your controls."/>'));
    assert.ok(html.includes("<title>Marco: 1.40 g · 98/100. Your controls.</title>"));
    assert.equal(html.match(/content="Touchdown at 420 m\. 340 ft · Calm and clear\. [^"]*"/g)?.length, 2); // description and og:description
    assert.ok(html.includes("share-card.jpg"));
    assert.ok(html.endsWith("<body>Runway 35</body>"));
    assert.equal(r.headers.get("x-kept"), "1");
    assert.equal(r.headers.get("etag"), null); // the file's, not this page's
  });
  it("says when it opens the report and the replay", async () => {
    const html = await (await site().get("/duel?flight=" + flight + "&from=Marco&landing=" + "a".repeat(32) + "&view=replay")).text();
    assert.ok(html.includes("<title>Marco: 1.40 g · 98/100. Watch the replay.</title>"));
    assert.ok(html.includes("See the landing’s report and replay"));
  });
  it("never shows a name the app would not allow", async () => {
    const html = await (await site().get("/duel?flight=" + flight + "&from=" + encodeURIComponent('"><script>alert(1)</script>'))).text();
    assert.ok(!html.includes("<script"));
    assert.ok(html.includes('content="1.40 g · 98/100. Your controls."'));
  });
  it("escapes what it writes", () => {
    const html = withPreview(PAGE, { title: 'a"<b>&$1', description: "$&" });
    assert.ok(html.includes('<meta property="og:title" content="a&quot;&lt;b&gt;&amp;$1"/>'));
    assert.ok(html.includes('<meta property="og:description" content="$&amp;"/>'));
  });
  it("leaves an expired or broken link, and every other page, as the file is", async () => {
    for (const path of ["/duel", "/duel?flight=1.2020-01-01.c.7.98.140.0.420", "/duel?flight=x&from=Marco", "/privacy?flight=" + flight]) {
      const r = await site().get(path);
      assert.equal(await r.text(), PAGE, path);
      assert.equal(r.headers.get("etag"), '"abc"');
    }
  });
  it("asks for the whole page even when the browser has the file already", async () => {
    const s = site();
    await s.get("/duel?flight=" + flight, { headers: { "if-none-match": '"abc"' } });
    assert.equal(s.asked[0].headers.get("if-none-match"), null);
  });
});

describe("what Apple asks the site", () => {
  it("names the app and the shared links it opens, as JSON", async () => {
    const s = site();
    const r = await s.get("/.well-known/apple-app-site-association");
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type")!, /^application\/json/);
    const [details] = ((await r.json()) as { applinks: { details: { appIDs: string[]; components: { "/": string }[] }[] } }).applinks.details;
    assert.deepEqual(details.appIDs, ["P9325MZT5S.com.msro13.flighttrain"]);
    assert.deepEqual(details.components.map((c) => c["/"]), ["/duel", "/replays", "/community"]);
    assert.equal(s.asked.length, 0);
  });
});
