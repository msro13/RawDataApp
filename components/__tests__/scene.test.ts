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

import { drawScene, lightShown, noseLine, projector, type OutsidePose } from "../flightgame/outside/scene";
import { SHOULDER, sillFall, type Sill } from "../flightgame/outside/sill";
import { ceilingWeather } from "../flightgame/setup/weather";
import { gameStartPlan } from "../../sim/headless/scenarios";
import { GAME_ILS } from "../../sim/world/runways";

// A phone in portrait (393 pt wide, a 59 pt status bar): the window runs
// from under the game's bar to the glareshield's edge (the layout of 18 Nov
// 2026: the cockpit shorter, the window taller; the edge level over the FMA
// since 20 Nov 2026).
const W = 393;
const H = 330;
const TOP = 99;
const SILL: Sill = { y: 260.3, cx: 196.5, flat: 119.9, k: 0.333, drop: 133.2, shoulder: SHOULDER.portrait };
const NOSE = noseLine(W, TOP, SILL.y);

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
  const ils = GAME_ILS;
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
  drawScene(r.ctx, W, H, onGlidePath(heightFt), ceilingWeather(ceilingFt), NOSE, sill);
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
    // The window's top edge at the nose or a little under it (noseLine):
    // at 200 ft the barrettes show from 250 m ahead or nearer, eleven rows
    // of them out to the visibility. With the view's centre at the middle
    // of the window, the nearest was 340 m ahead: eight rows.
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

// The game's windows on a phone: portrait as above; landscape (852 pt wide,
// 21 pt for the home indicator), the window from under the game's bar to
// the top of the glareshield's arch over the PFD, 5° deep.
const WINDOWS: { name: string; w: number; top: number; sill: Sill }[] = [
  { name: "portrait", w: W, top: TOP, sill: SILL },
  { name: "landscape", w: 852, top: 40, sill: { y: 116.1, cx: 426.5, flat: 95.4, k: 0.265, drop: 44, shoulder: SHOULDER.landscape } },
];

// Where the runway's threshold and its aiming point show from a pose: in
// the window, or why not.
function runwayIn(win: (typeof WINDOWS)[number], pose: OutsidePose): string | null {
  const ils = GAME_ILS;
  const { cam, proj } = projector(win.w, noseLine(win.w, win.top, win.sill.y), pose);
  for (const a of [0, 300]) {
    const p = proj(cam(ils.thresholdX_m + a * Math.cos(ils.runwayCourseRad), ils.thresholdY_m + a * Math.sin(ils.runwayCourseRad), 0));
    const foot = win.sill.y + sillFall(p.x, win.sill);
    if (p.x < 0 || p.x > win.w) return `${a} m in: off the side, x ${p.x.toFixed(0)}`;
    if (p.y < win.top + 4) return `${a} m in: under the bar, y ${p.y.toFixed(0)} (top ${win.top})`;
    if (p.y > foot - 4) return `${a} m in: behind the glareshield, y ${p.y.toFixed(0)} (edge ${foot.toFixed(0)})`;
  }
  return null;
}

describe("the windshield's framing", () => {
  // The game's starts: level at 3,000 ft far out, on the glideslope nearer
  // in, straight in or joining at 20°.
  const starts = [
    [15, 0],
    [12, 0],
    [10, 0],
    [8, 20],
    [5, 20],
    [5, 0],
    [3, 0],
    [2, 0],
  ] as const;
  for (const win of WINDOWS) {
    it(`shows the runway at every start, level or on the glideslope, in ${win.name}`, () => {
      for (const [distNm, angleDeg] of starts) {
        const plan = gameStartPlan({ distNm, angleDeg, side: "R" });
        const s = plan.state;
        const pose: OutsidePose = {
          northM: s.x,
          eastM: s.y,
          heightFt: (-s.z - GAME_ILS.thresholdElevation_m) / 0.3048, // above the runway
          headingDeg: (s.psi * 180) / Math.PI,
          pitchDeg: (s.theta * 180) / Math.PI,
          bankDeg: 0,
        };
        const why = runwayIn(win, pose);
        assert.equal(why, null, `${distNm} NM, ${angleDeg}°: ${why}`);
      }
    });

    it(`shows the runway at the 200 ft minima in ${win.name}`, () => {
      assert.equal(runwayIn(win, onGlidePath(200)), null);
    });
  }

  it("puts the nose under the window's top in portrait, well above it in landscape", () => {
    const [portrait, landscape] = WINDOWS.map((win) => win.top - noseLine(win.w, win.top, win.sill.y));
    assert.ok(portrait < -38 && portrait > -48, `portrait: ${portrait} pt`); // 5.6° under
    assert.ok(landscape > 62 && landscape < 85, `landscape: ${landscape} pt`); // 4.5° above
  });

  it("shows sky in the window on the glideslope in portrait: the horizon almost a third of the way down", () => {
    // On the glideslope at 1,500 ft, pitch 1° (TestFlight 1.8.0, 18 Nov 2026:
    // a sixth of the way down was too little sky, then "the camera a tiny
    // bit lower").
    const win = WINDOWS[0];
    const pose = { ...onGlidePath(1500), pitchDeg: 1 };
    const { cam, proj } = projector(win.w, noseLine(win.w, win.top, win.sill.y), pose);
    const far = proj(cam(pose.northM + 100_000 * Math.cos((pose.headingDeg * Math.PI) / 180), pose.eastM + 100_000 * Math.sin((pose.headingDeg * Math.PI) / 180), 0));
    const down = (far.y - win.top) / (win.sill.y - win.top);
    assert.ok(down > 0.28 && down < 0.4, `the horizon ${(down * 100).toFixed(0)} % down the window`);
  });
});
