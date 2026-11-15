// The windshield's scene (components/flightgame/outside/scene.ts) at the
// minima: what is drawn, on a canvas that only records it. At the ceiling
// the aircraft is out of the cloud, and the approach lights show over the
// glareshield (the design critique, 14 Nov 2026: at 200 ft under a 200 ft
// ceiling the view was all cloud, and the lights showed faintly at 170 ft).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drawScene, lightShown, type OutsidePose } from "../flightgame/outside/scene";
import type { Sill } from "../flightgame/outside/sill";
import { ceilingWeather } from "../flightgame/setup/weather";
import { defaultILS } from "../../sim/world/ils";

// A phone in portrait (393 pt wide, a 59 pt status bar): the window runs
// from under the game's bar to the glareshield's level part.
const W = 393;
const H = 289;
const TOP = 99;
const SILL: Sill = { y: 229.4, x0: 71.9, x1: 321.1, slope: 0.82, drop: 58.8 };

type Rect = { x: number; y: number; half: number; alpha: number };

// A 2D context that records the squares filled (the lights: the runway's
// pieces are polygons) and the whole-canvas fills in a plain colour (the
// cloud; the sky under everything is a gradient).
function recorder() {
  const lights: Rect[] = [];
  const washes: { style: unknown; alpha: number }[] = [];
  let path: Rect[] = [];
  const state: Record<string, unknown> = { globalAlpha: 1, fillStyle: "" };
  const ctx = new Proxy(state, {
    get(target, key: string) {
      if (key in target) return target[key];
      if (key === "beginPath") return () => (path = []);
      if (key === "rect") return (x: number, y: number, w: number) => path.push({ x: x + w / 2, y: y + w / 2, half: w / 2, alpha: 0 });
      if (key === "fill")
        return () => {
          for (const r of path) lights.push({ ...r, alpha: target.globalAlpha as number });
          path = [];
        };
      if (key === "fillRect")
        return (_x: number, _y: number, w: number, h: number) => {
          if (w >= W && h >= H && typeof target.fillStyle === "string") {
            washes.push({ style: target.fillStyle, alpha: target.globalAlpha as number });
          }
        };
      if (key === "createLinearGradient") return () => ({ addColorStop() {} });
      return () => {};
    },
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, lights, washes };
}

// On the glide path at a height above the runway, in the approach's attitude.
function onGlidePath(heightFt: number): OutsidePose {
  const ils = defaultILS;
  const d = (heightFt * 0.3048 - ils.tch_m) / Math.tan((ils.glidePathDeg * Math.PI) / 180);
  return {
    northM: ils.thresholdX_m - d * Math.cos(ils.runwayCourseRad),
    eastM: ils.thresholdY_m - d * Math.sin(ils.runwayCourseRad),
    heightFt,
    headingDeg: (ils.runwayCourseRad * 180) / Math.PI,
    pitchDeg: 2.5,
    bankDeg: 0,
  };
}

function draw(heightFt: number, ceilingFt: number | null, sill: Sill | undefined = SILL) {
  const r = recorder();
  drawScene(r.ctx, W, H, onGlidePath(heightFt), ceilingWeather(ceilingFt), TOP, sill);
  // The lights a pilot would make out: in the window, drawn at a quarter of
  // their brightness or more (the glow round them is fainter and larger).
  const seen = r.lights.filter((l) => l.alpha >= 0.25 && l.y > TOP && l.y < SILL.y && l.x > 0 && l.x < W);
  return { ...r, seen };
}

describe("the windshield's scene at the minima", () => {
  it("is all cloud above the cloud's ragged base", () => {
    const { lights, washes } = draw(261, 200);
    assert.equal(lights.length, 0);
    assert.equal(washes.length, 1);
  });

  it("is out of the cloud at the ceiling", () => {
    const { washes } = draw(200, 200);
    assert.equal(washes.length, 0, "no cloud over the view at the ceiling");
    const thinning = draw(230, 200).washes;
    assert.equal(thinning.length, 1);
    assert.ok(thinning[0].alpha > 0.2 && thinning[0].alpha < 0.8, `the cloud thins out above its base: ${thinning[0].alpha}`);
  });

  it("shows the approach lights at 200 ft under a 200 ft ceiling (RVR 550 m)", () => {
    const { seen } = draw(200, 200);
    // Barrettes of five, 30 m apart: ten rows of them or more.
    assert.ok(seen.length >= 50, `${seen.length} lights seen`);
    // On the centreline, ahead: about the middle of the window's width.
    const mid = seen.reduce((s, l) => s + l.x, 0) / seen.length;
    assert.ok(Math.abs(mid - W / 2) < 2, `centred: ${mid}`);
  });

  it("shows no lights at 200 ft under a 100 ft ceiling", () => {
    assert.equal(draw(200, 100).lights.length, 0);
    assert.ok(draw(100, 100).seen.length >= 15, "but does at its own ceiling");
  });

  it("shows the ground from nearer in than a view centred in the window", () => {
    // The window's top edge level with the nose: at 200 ft the barrettes
    // show from 250 m ahead, eleven rows of them out to the visibility. With
    // the view's centre at the middle of the window, the nearest was 340 m
    // ahead: eight rows.
    const { seen } = draw(200, 200);
    const rows = new Set(seen.map((l) => Math.round(l.y * 10)));
    assert.ok(rows.size >= 10, `${rows.size} rows of lights`);
    const lowest = Math.max(...seen.map((l) => l.y));
    assert.ok(lowest > SILL.y - 14, `the nearest sits just above the glareshield: ${lowest}`);
  });
});

describe("a light's brightness on the display", () => {
  it("is nothing at the limit it is seen from, and full alongside", () => {
    assert.equal(lightShown(0.05), 0);
    assert.equal(lightShown(0.01), 0);
    assert.equal(lightShown(1), 1);
  });

  it("is faint at the visibility and bright at half of it", () => {
    // What is left of a light at d: exp(-3 d / (1.5 × the visibility)).
    const at = (dOverVis: number) => lightShown(Math.exp((-3 * dOverVis) / 1.5));
    assert.ok(at(1) > 0.12 && at(1) < 0.3, `at the visibility: ${at(1)}`);
    assert.ok(at(0.5) > 0.45, `at half of it: ${at(0.5)}`);
    assert.ok(at(1.2) < at(1) && at(1) < at(0.8) && at(0.8) < at(0.5), "brighter the nearer");
  });
});
