// Compare the scripts required by the HTML of one or more local Expo web
// exports. No server, asset upload or simulated timing. Gzip per response.
// node scripts/web-entry-size.mjs dist [other-export]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const entries = ["duel", "onboarding", "home", "train", "systemsquiz", "flashcards", "flightgame/play"];
for (const root of process.argv.length > 2 ? process.argv.slice(2) : ["dist"]) {
  const cache = new Map();
  console.log(root);
  console.table(entries.map(route => {
    const html = readFileSync(join(root, route + ".html"), "utf8");
    const scripts = new Set(Array.from(html.matchAll(/<script\b[^>]*\bsrc="(\/_expo\/[^"]+\.js)"/g), m => m[1]));
    if (!scripts.size) throw new Error("Missing Expo scripts on /" + route);
    let bytes = 0;
    let gzip = 0;
    for (const src of scripts) {
      if (!cache.has(src)) {
        const content = readFileSync(join(root, src));
        cache.set(src, { raw: content.length, zipped: gzipSync(content).length });
      }
      const { raw, zipped } = cache.get(src);
      bytes += raw;
      gzip += zipped;
    }
    return { route, scripts: scripts.size, bytes, gzip };
  }));
}
