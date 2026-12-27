// The landing report's picture and its points (components/flightgame/
// landing/runwayTrace.ts): the flare's path, its scale and its labels, and
// what each figure cost.
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LandingEntry } from "@/components/flightgame/landing/history";
import {
  costsOf,
  dashesOf,
  earlierOf,
  glowOf,
  GROUND_Y,
  onPicture,
  pictureLabel,
  placeLabel,
  scaleOf,
  sideOf,
  STRIP_HALF,
  STRIP_Y,
  traceOf,
} from "@/components/flightgame/landing/runwayTrace";
import { landingReport, RECORD_INIT, type LandingRecord, type Touchdown } from "@/sim/game/landing";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";
import { SCENERY_ILS } from "@/sim/world/runways";

const TD: Touchdown = {
  sinkFpm: 80,
  distM: 400,
  centreM: 0.2,
  casKt: 130,
  vappKt: 134,
  pitchDeg: 5,
  bankDeg: 0.3,
  floatS: 6,
  leversIdle: true,
  crashed: false,
  spoilersArmed: true,
  crabDeg: 0.2,
};
const reportOf = (td: Partial<Touchdown> = {}, r: Partial<LandingRecord> = {}) =>
  landingReport({ ...RECORD_INIT, t: 40, at50: 30, touchdown: { ...TD, ...td }, tdT: 31, peakG: 1.06, spoilersOut: true, ...r })!;

// A film along the runway's course: d m past the threshold, h m up.
const course = (() => {
  // Two points along the runway, from the ILS itself.
  const c = SCENERY_ILS.runwayCourseRad;
  return { n: Math.cos(c), e: Math.sin(c) };
})();
const frame = (t: number, d: number, h: number, wheels = false) =>
  ({ t, n: SCENERY_ILS.thresholdX_m + d * course.n, e: SCENERY_ILS.thresholdY_m + d * course.e, h, wheels }) as ReplayFrame;
const film = (frames: ReplayFrame[], crashed = false): ReplayTrack => ({ frames, sinkFpm: 110, crashed });
const REST = 3.4; // the CG over the ground, on the wheels
const flare = Array.from({ length: 151 }, (_, k) => {
  const t = -5 + k / 30;
  return frame(t, 400 + t * 68, REST + 0.5 * t * t, t >= 0);
});
const after = (k0: number, n: number, up: (k: number) => number) =>
  Array.from({ length: n }, (_, k) => frame((k0 + k) / 30, 400 + ((k0 + k) / 30) * 68, REST + up(k), up(k) === 0));

describe("the flare's path", () => {
  it("runs from the threshold to the wheels, over the runway", () => {
    const p = traceOf(film([...flare, ...after(1, 60, () => 0)]));
    assert.ok(Math.abs(p[0].d - 60) < 0.5);
    const last = p[p.length - 1];
    assert.ok(Math.abs(last.d - 400) < 0.5);
    assert.equal(last.h, 0);
    assert.ok(Math.abs(p[0].h - 12.5) < 0.01);
    assert.ok(p.length < 45, "a few dozen points");
  });

  it("goes on through a bounce, until the wheels stay down", () => {
    const hop = [...after(1, 3, () => 0), ...after(4, 20, (k) => 0.02 + Math.sin((k / 20) * Math.PI)), ...after(24, 30, () => 0)];
    const p = traceOf(film([...flare, ...hop]));
    assert.ok(p[p.length - 1].d > 440 && p[p.length - 1].d < 470);
    assert.equal(p[p.length - 1].h, 0);
    assert.ok(Math.max(...p.filter((q) => q.d > 402).map((q) => q.h)) > 0.8);
  });

  it("is nothing without a film", () => {
    assert.deepEqual(traceOf(null), []);
    assert.deepEqual(traceOf(film([])), []);
  });
});

describe("its scale", () => {
  it("holds the touchdown and the path, long, short and high", () => {
    for (const [w, distM, h] of [[393, 353, 12], [320, 1500, 12], [560, -120, 12], [393, 400, 20]]) {
      const s = scaleOf(w, distM, [[{ d: 0, h }]]);
      assert.ok(s.x(distM) > 20 && s.x(distM) < w - 20, `${distM} m in ${w}`);
      assert.ok(s.y(h) >= 12 - 1e-9);
      assert.equal(s.y(0), GROUND_Y);
    }
  });

  it("keeps the height the flare begins at under the picture's top, the A350's too", () => {
    for (const ft of [30, 45]) assert.ok(scaleOf(393, 400, [], ft).y(ft * 0.3048) > 25, `${ft} ft`);
  });

  it("keeps a touchdown far off the centreline on the strip", () => {
    const s = scaleOf(393, 400, []);
    assert.ok(s.across(60) < STRIP_Y + STRIP_HALF && s.across(-60) > STRIP_Y - STRIP_HALF);
    assert.ok(s.across(5) > STRIP_Y, "right of the centreline is below it: the aircraft goes to the right");
  });

  it("has no picture for a crash away from the runway", () => {
    assert.ok(onPicture({ distM: 353, centreM: 2 }));
    assert.ok(onPicture({ distM: -80, centreM: 2 }));
    assert.ok(!onPicture({ distM: -2400, centreM: 0 }));
    assert.ok(!onPicture({ distM: 300, centreM: -400 }));
  });
});

describe("its labels", () => {
  const size = { w: 56, h: 18 };
  it("stand clear of the path, of each other and of the edge", () => {
    const line = [{ x: 60, y: 20 }, { x: 120, y: 90 }, { x: 180, y: GROUND_Y }];
    const l = placeLabel({ x: 180, y: GROUND_Y }, size, 393, [line], [])!;
    assert.equal(l.align, "left"); // after the touchdown, where nothing is
    const other = placeLabel({ x: 180, y: GROUND_Y }, size, 393, [line], [l])!;
    assert.ok(other.x + other.w <= l.x || other.y + other.h <= l.y || l.y + l.h <= other.y);
    const edge = placeLabel({ x: 360, y: GROUND_Y }, size, 393, [[{ x: 300, y: 100 }, { x: 360, y: GROUND_Y }]], [])!;
    assert.ok(edge.x + edge.w <= 385);
  });

  it("go left where the touchdown takes the right", () => {
    assert.equal(sideOf(180, 25, 393, 124), "right");
    assert.equal(sideOf(330, 25, 393, 124), "left");
  });

  it("draws a dashed line's strokes along the path", () => {
    const d = dashesOf([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }], 3, 4);
    assert.deepEqual(d[0], [{ x: 0, y: 0 }, { x: 3, y: 0 }]);
    assert.ok(Math.abs(d[1][0].x - 7) < 1e-6);
    assert.equal(dashesOf([{ x: 1, y: 1 }, { x: 1, y: 1 }], 3, 4).length, 0);
  });

  it("says it all for VoiceOver", () => {
    assert.equal(
      pictureLabel({ ...TD, sinkFpm: 250, distM: 684, centreM: -5.1 }),
      "Touchdown at 250 feet per minute, 684 metres down the runway, 5.1 metres left of the centreline. Aim for 300 to 450 metres."
    );
    assert.match(pictureLabel({ ...TD, distM: -40 }), /40 metres short of the runway, on the centreline/);
  });
});

describe("the touchdown's light", () => {
  it("is the app's own on a Butter, yellow with something lost, red for a hard one", () => {
    assert.equal(glowOf("butter"), "light");
    assert.equal(glowOf("smooth"), "fair");
    assert.equal(glowOf("bounced"), "fair");
    assert.equal(glowOf("hard"), "poor");
    assert.equal(glowOf("crash"), "poor");
  });
});

describe("the earlier touchdowns", () => {
  const entry = (distM: number | undefined, over: Partial<LandingEntry> = {}) =>
    ({ id: String(distM), at: "", kind: "challenge", title: "", detail: "", report: reportOf(), td: { g: 1.2, sinkFpm: 120, centreM: 1, distM, bounced: false }, ...over }) as LandingEntry;
  it("are the landing game's newest, where they are known", () => {
    const h = [...Array.from({ length: 12 }, (_, k) => entry(300 + k)), entry(undefined), entry(999, { kind: "approach" })];
    const e = earlierOf(h);
    assert.equal(e.length, 8);
    assert.equal(e[7].distM, 311);
  });
});

describe("what cost points", () => {
  it("adds up to the score, the costliest first", () => {
    for (const td of [{}, { distM: 684, casKt: 121, floatS: 11.2, sinkFpm: 250 }, { sinkFpm: 508, distM: 242 }, { centreM: 6.3, bankDeg: 2.6, crabDeg: 3.1 }]) {
      const rep = reportOf(td);
      const c = costsOf(rep, { ...TD, ...td });
      assert.equal(c.reduce((a, x) => a + x.lost, 0), 100 - rep.score, JSON.stringify(td));
      for (let k = 1; k < c.length; k++) assert.ok(c[k - 1].lost >= c[k].lost);
      assert.ok(c.every((x) => x.lost > 0));
    }
  });

  it("says the speed and the distance shortly", () => {
    const td = { distM: 684, casKt: 121 };
    const c = costsOf(reportOf(td), { ...TD, ...td });
    assert.equal(c.find((x) => x.label === "Speed")!.value, "121 kt, 13 kt slow");
    assert.equal(c.find((x) => x.label === "Touchdown")!.value, "684 m in");
  });

  it("is empty for a clean landing and for a crash", () => {
    assert.deepEqual(costsOf(reportOf(), TD), []);
    assert.deepEqual(costsOf(reportOf({ crashed: true }), { ...TD, crashed: true }), []);
  });

  it("does not take off more than each figure cost when the score is at its floor", () => {
    const td = { distM: -50, sinkFpm: 1400, casKt: 180, centreM: 30, bankDeg: 9, pitchDeg: 14 };
    const rep = reportOf(td, { bounced: true, tailStrike: true });
    assert.equal(rep.score, 0);
    const most = Math.ceil(Math.max(...rep.items.map((i) => i.lost)));
    assert.ok(costsOf(rep, { ...TD, ...td }).every((c) => c.lost <= most));
  });
});
