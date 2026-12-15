// The animated splash (components/splash, decided 8 Dec 2026): it starts
// and ends on the icon at rest (so it takes over from the native splash
// without a jump), the pieces really go away and come back, the bird
// banks and rolls out, the phone's taps come as the pieces land, and the
// layers' images are in step with where the script that drew them says
// they sit, the native splash's size and colour with app.json's.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { HOME } from "../flightgame/theme";
import { BIRD_PIVOT, GLOW_RECTS, HALO_RECT, ICON_UNITS, RECTS } from "../splash/layers.data";
import {
  arrival,
  AWAY,
  away,
  bank,
  FADE_MS,
  glintOpacity,
  glow,
  type Piece,
  LEVEL_MS,
  PIECE_MS,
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
    assert.equal(stillOpacity(0), 1);
    assert.equal(splashOpacity(0), 1);
    assert.equal(glintOpacity(0), 0);
    for (const p of PIECES) assert.equal(glow(0, p), 0, p);
  });

  it("pulls every piece away and banks the bird, then puts them back", () => {
    for (const p of PIECES) assert.ok(Math.abs(away(OUT_MS, p) - 1) < 1e-9, p);
    assert.ok(Math.abs(bank(OUT_MS) - BANK_DEG) < 1e-9);
    for (const p of PIECES) assert.ok(Math.abs(away(PIECE_MS[p][1], p)) < 1e-9, `${p} home at the end of its window`);
    for (const p of PIECES) assert.ok(Math.abs(away(SPLASH_MS, p)) < 1e-9, p);
    assert.ok(Math.abs(bank(SPLASH_MS)) < 1e-9);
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
    assert.equal(list.length, 4);
    assert.ok(list.some((x) => x.tap === "tick" && x.at === LEVEL_MS), "a tick as the bird's wings come level");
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
  it("cover the icon: the field whole, every piece on it, the bird banking about its ring", () => {
    assert.deepEqual([...RECTS.field], [0, 0, ICON_UNITS, ICON_UNITS]);
    for (const p of ["marksL", "marksR", "pointer", "bird"] as const) {
      const [x0, y0, x1, y1] = RECTS[p];
      assert.ok(x0 >= 0 && y0 >= 0 && x1 <= ICON_UNITS && y1 <= ICON_UNITS, p);
    }
    const [x0, y0, x1, y1] = RECTS.bird;
    assert.ok(BIRD_PIVOT.x > x0 && BIRD_PIVOT.x < x1 && BIRD_PIVOT.y > y0 && BIRD_PIVOT.y < y1);
    for (const t of each()) assert.ok(Math.abs(bank(t)) <= 1.2 * BANK_DEG, `bank ${bank(t)} at ${t} ms`);
  });

  it("send the bird up out of the icon, whole", () => {
    assert.ok(AWAY.bird * ICON_UNITS > RECTS.bird[1] * 0.9, "the bird goes up past the icon's top");
  });

  it("slide the bank marks, whole, right off the icon's sides", () => {
    assert.ok(RECTS.marksL[0] > 0 && RECTS.marksR[2] < ICON_UNITS, "each set of marks is whole inside the icon");
    assert.ok(AWAY.marks * ICON_UNITS > RECTS.marksL[2], "the left group goes right off the icon");
    assert.ok(ICON_UNITS - AWAY.marks * ICON_UNITS < RECTS.marksR[0], "the right group goes right off the icon");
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
