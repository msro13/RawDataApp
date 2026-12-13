// The Cloudflare build's post-export step: the files whose paths hold an `@`
// move to `@`-free paths, and the exported pages and chunks name them there.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { atFree, atFreeAssets } from "../atFreeAssets.mjs";

const FONTS = "assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts";
const ICONS = `${FONTS}/MaterialIcons.abc123.ttf`;
const B612 = "assets/assets/fonts/b612/B612Mono-Regular.def456.ttf";
const CHUNK = "_expo/static/js/web/__common-0123.js";

const dirs = [];
after(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function put(dist, rel, content) {
  mkdirSync(path.dirname(path.join(dist, rel)), { recursive: true });
  writeFileSync(path.join(dist, rel), content);
}

function exported() {
  const dist = mkdtempSync(path.join(os.tmpdir(), "at-free-"));
  dirs.push(dist);
  put(dist, ICONS, "icon font");
  put(dist, B612, "b612 font");
  put(dist, CHUNK, `__d(function(e,c,t,o,s){"use strict";s.exports="/${ICONS}"});`);
  put(
    dist,
    "home.html",
    `<style>@font-face{font-family:"material";src:url("/${ICONS}")}` +
      `@font-face{font-family:"B612Mono";src:url("/${B612}")}@media (min-width:768px){body{margin:0}}</style>`,
  );
  return dist;
}

const read = (dist, rel) => readFileSync(path.join(dist, rel), "utf8");

test("atFree replaces every @ of a path", () => {
  assert.equal(atFree("assets/node_modules/@expo/x/icon@2x.png"), "assets/node_modules/_at_expo/x/icon_at_2x.png");
  assert.equal(atFree(B612), B612);
});

test("moves the @ files and rewrites their references", () => {
  const dist = exported();
  const result = atFreeAssets(dist);
  const moved = atFree(ICONS);

  assert.deepEqual(result.moved, [[ICONS, moved]]);
  assert.deepEqual(result.rewritten.sort(), [CHUNK, "home.html"]);
  assert.equal(existsSync(path.join(dist, ICONS)), false);
  assert.equal(read(dist, moved), "icon font");
  assert.equal(read(dist, B612), "b612 font");

  assert.equal(read(dist, CHUNK), `__d(function(e,c,t,o,s){"use strict";s.exports="/${moved}"});`);
  const html = read(dist, "home.html");
  assert.ok(html.includes(`src:url("/${moved}")`));
  assert.ok(html.includes(`src:url("/${B612}")`));
  assert.equal(html.match(/@font-face/g)?.length, 2);
  assert.ok(html.includes("@media (min-width:768px)"));
  assert.ok(!html.includes("node_modules/@"));
});

test("a second run changes nothing", () => {
  const dist = exported();
  atFreeAssets(dist);
  const chunk = read(dist, CHUNK);
  assert.deepEqual(atFreeAssets(dist), { moved: [], rewritten: [] });
  assert.equal(read(dist, CHUNK), chunk);
});

test("refuses to overwrite a file already at the @-free path", () => {
  const dist = exported();
  put(dist, atFree(ICONS), "another font");
  assert.throws(() => atFreeAssets(dist), /already exists/);
  assert.equal(read(dist, ICONS), "icon font");
  assert.equal(read(dist, atFree(ICONS)), "another font");
});
