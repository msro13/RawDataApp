// The animated splash (components/splash, decided 8 Dec 2026): it starts
// and ends on the icon at rest (so it takes over from the native splash
// without a jump), the pieces really go away and come back, the sphere
// stays within what its layers cover, the phone's taps come as the pieces
// land, and the layers' images are in step with where the script that cut
// them says they sit, the native splash's size and colour with app.json's.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { HOME } from "../flightgame/theme";
import { GLOW_RECTS, HALO_RECT, ICON_UNITS, MAX_BANK_DEG, MAX_PITCH, RECTS, WORLD } from "../splash/layers.data";
import {
  arrival,
  AWAY,
  away,
  bank,
  FADE_MS,
  glintOpacity,
  glow,
  type Piece,
  PIECE_MS,
  pitch,
  OUT_MS,
  BANK_DEG,
  SPLASH_MS,
  SPLASH_SIZE,
  splashOpacity,
  stillOpacity,
  STILL_MS,
  taps,
} from "../splash/timeline";

const ROOT = join(__dirname, "..", "..");
const PIECES = Object.keys(PIECE_MS) as Piece[];
const each = (step = 5) => Array.from({ length: SPLASH_MS / step + 1 }, (_, i) => i * step);

describe("the splash's choreography", () => {
  it("starts on the icon at rest, as the native splash shows it", () => {
    for (const p of PIECES) assert.equal(away(0, p), 0, p);
    assert.equal(bank(0), 0);
    assert.equal(pitch(0), 0);
    assert.equal(stillOpacity(0), 1);
    assert.equal(splashOpacity(0), 1);
    assert.equal(glintOpacity(0), 0);
    for (const p of [...PIECES, "bar" as const]) assert.equal(glow(0, p), 0, p);
  });

  it("pulls every piece away and banks the sphere, then puts them back", () => {
    for (const p of PIECES) assert.ok(Math.abs(away(OUT_MS, p) - 1) < 1e-9, p);
    assert.ok(Math.abs(bank(OUT_MS) - BANK_DEG) < 1e-9);
    for (const p of PIECES) assert.ok(Math.abs(away(PIECE_MS[p][1], p)) < 1e-9, `${p} home at the end of its window`);
    for (const p of PIECES) assert.ok(Math.abs(away(SPLASH_MS, p)) < 1e-9, p);
    assert.ok(Math.abs(bank(SPLASH_MS)) < 1e-9);
    assert.ok(Math.abs(pitch(SPLASH_MS)) < 1e-9);
  });

  it("springs past each piece's place and the wings level, as a roll-out", () => {
    for (const p of PIECES) {
      const least = Math.min(...each().map((t) => away(t, p)));
      assert.ok(least < -0.03 && least > -0.15, `${p} overshoots by ${least}`);
    }
    const leastBank = Math.min(...each().map(bank));
    assert.ok(leastBank < 0 && leastBank > -0.15 * BANK_DEG, `the roll-out overshoots to ${leastBank}°`);
  });

  it("lands each piece at its arrival (where the phone taps)", () => {
    for (const p of PIECES) {
      const at = arrival(p);
      assert.ok(Math.abs(away(at, p)) < 1e-9, p);
      assert.ok(away(at - 20, p) > 0, `${p} still coming in just before`);
      assert.ok(glow(at, p) > 0.95, `${p} lights up as it lands`);
    }
  });

  it("taps the phone in order, before the fade, the bird last and firmest", () => {
    const list = taps();
    assert.equal(list.length, 5);
    for (let i = 1; i < list.length; i++) assert.ok(list[i].at > list[i - 1].at);
    assert.ok(list[0].at > STILL_MS && list[list.length - 1].at < FADE_MS[0]);
    assert.equal(list[list.length - 1].tap, "heavy");
    assert.equal(list[list.length - 1].at, arrival("bird"));
  });

  it("ends faded out into the app, about two seconds after it starts", () => {
    assert.equal(splashOpacity(FADE_MS[0]), 1);
    assert.equal(splashOpacity(SPLASH_MS), 0);
    assert.ok(SPLASH_MS >= 1500 && SPLASH_MS <= 2500);
  });
});

describe("the splash's layers", () => {
  it("cover the icon however the sphere banks and pitches", () => {
    for (const t of each()) {
      assert.ok(Math.abs(bank(t)) <= MAX_BANK_DEG, `bank ${bank(t)} at ${t} ms`);
      assert.ok(Math.abs(pitch(t)) <= MAX_PITCH, `pitch ${pitch(t)} at ${t} ms`);
    }
    assert.deepEqual([...RECTS.sphere], [...WORLD]);
    assert.ok(RECTS.bar[0] <= WORLD[0] && RECTS.bar[2] >= WORLD[2], "the bar runs across the whole sphere");
  });

  it("carry the wings' arms on far enough for their overshoot", () => {
    const inwards = -Math.min(...each().map((t) => away(t, "wings"))) * AWAY.wing * ICON_UNITS;
    assert.ok(-RECTS.wingL[0] >= inwards, `left arm ${-RECTS.wingL[0]} for ${inwards}`);
    assert.ok(RECTS.wingR[2] - ICON_UNITS >= inwards, `right arm ${RECTS.wingR[2] - ICON_UNITS} for ${inwards}`);
    assert.ok(AWAY.wing * ICON_UNITS > RECTS.wingL[2], "the left wing goes right off the icon");
    assert.ok(ICON_UNITS - AWAY.wing * ICON_UNITS < RECTS.wingR[0], "the right wing goes right off the icon");
  });

  it("are the images, in their rects' proportions", () => {
    const dir = join(ROOT, "assets", "images", "splash");
    const files = readdirSync(dir).sort();
    const rect = (name: string) => {
      const key = name.replace(/\.(png|jpg)$/, "");
      if (key.startsWith("glow-")) return GLOW_RECTS[key.slice(5) as keyof typeof GLOW_RECTS];
      if (key === "halo") return HALO_RECT;
      if (key === "glint") return null;
      return RECTS[key as keyof typeof RECTS];
    };
    const source = readFileSync(join(ROOT, "components", "splash", "AnimatedSplash.tsx"), "utf8");
    for (const f of files) {
      assert.ok(source.includes(`assets/images/splash/${f}`), `${f} is shown`);
      const r = rect(f);
      if (r === null) continue;
      assert.ok(r, `${f} has a rect`);
      const [w, h] = size(join(dir, f));
      const ratio = (r[2] - r[0]) / (r[3] - r[1]);
      assert.ok(Math.abs(w / h / ratio - 1) < 0.02, `${f}: ${w}x${h} for a rect of ${r[2] - r[0]}x${r[3] - r[1]}`);
    }
  });

  it("take over from the native splash: app.json's size and colour", () => {
    const app = JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8"));
    const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-splash-screen")[1];
    assert.equal(plugin.imageWidth, SPLASH_SIZE);
    assert.equal(plugin.backgroundColor.toLowerCase(), HOME.backdrop.toLowerCase());
    assert.equal(plugin.image, "./assets/images/splash-icon.png");
  });
});

// A PNG's or a JPEG's width and height, from its header.
function size(path: string): [number, number] {
  const b = readFileSync(path);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  let at = 2;
  while (at < b.length) {
    const marker = b.readUInt16BE(at);
    const len = b.readUInt16BE(at + 2);
    if (marker >= 0xffc0 && marker <= 0xffcf && marker !== 0xffc4 && marker !== 0xffc8 && marker !== 0xffcc) {
      return [b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)];
    }
    at += 2 + len;
  }
  throw new Error(`${path}: no size`);
}
