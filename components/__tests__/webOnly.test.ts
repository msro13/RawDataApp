// What only the web may use. expo-router's Head, on iOS, offers the page to
// Handoff and Spotlight and, with no web origin in the app's config, shows
// the tester an alert ("Expo Head: Add the handoff origin to the Expo
// Config"; TestFlight 3.0 (48), Privacy and Support, 7 Dec 2026). A page's
// title goes through components/PageHead, whose .web.tsx alone imports it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "__tests__" || name.startsWith(".")) continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

describe("web only", () => {
  it("imports expo-router's Head only in .web files", () => {
    const files = [...sources(path.join(ROOT, "app")), ...sources(path.join(ROOT, "components"))];
    const users = files.filter((f) => /from\s+["']expo-router\/head["']/.test(readFileSync(f, "utf8")));
    assert.ok(users.length > 0, "the web's PageHead uses it");
    for (const f of users) {
      assert.match(path.basename(f), /\.web\.tsx?$/, `${path.relative(ROOT, f)} imports expo-router/head outside the web`);
    }
  });
});
