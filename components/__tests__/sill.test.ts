// The windshield's lower edge (components/flightgame/outside/sill.ts): pure
// geometry, shared by the scene's clip and the game screen's layout.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LEVEL_AT, sillDepth, sillFall, sillOutline, STRAIGHT_TO, type Sill } from "../flightgame/outside/sill";

// As on a narrow phone: the level part 72 pt in from each side, a fall of
// 0.82 to 70 pt.
const PHONE: Sill = { y: 229, x0: 72, x1: 321, slope: 0.82, drop: 70 };
// As on an iPad: the edge falls its whole drop, then runs level to the sides.
const PAD: Sill = { y: 240, x0: 254, x1: 580, slope: 0.82, drop: 77 };

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≈ ${b}`);
// Today's straight fall until 18 Nov 2026, which the curve replaced.
const straightFall = (x: number, s: Sill) => {
  const out = x < s.x0 ? s.x0 - x : x > s.x1 ? x - s.x1 : 0;
  return Math.min(s.drop, s.slope * out);
};

describe("the windshield's sill", () => {
  it("is level between its ends and falls either side, by its drop at most", () => {
    assert.equal(sillFall(100, PHONE), 0);
    assert.equal(sillFall(72, PHONE), 0);
    // Near the level part, straight at its slope.
    near(sillFall(62, PHONE), 8.2);
    near(sillFall(331, PHONE), 8.2);
    // Then a curve that reaches the whole drop sooner.
    const run = PHONE.drop / PHONE.slope;
    near(sillFall(PHONE.x0 - LEVEL_AT * run, PHONE), 70);
    assert.equal(sillFall(0, PHONE), 70);
    assert.equal(sillFall(0, PAD), 77);
    assert.equal(sillFall(834, PAD), 77);
  });

  it("is never above the straight fall it replaced, and lower past its straight part", () => {
    for (const s of [PHONE, PAD]) {
      const run = s.drop / s.slope;
      for (let x = 0; x <= 834; x += 0.5) assert.ok(sillFall(x, s) >= straightFall(x, s) - 1e-9, `x ${x}`);
      const mid = s.x0 - ((STRAIGHT_TO + LEVEL_AT) / 2) * run;
      if (mid > 0) assert.ok(sillFall(mid, s) > straightFall(mid, s) + 0.1 * s.drop, "lower in the curve");
    }
  });

  it("is one smooth curve: monotone, its slope continuous where the straight part meets the curve and the curve the level", () => {
    const run = PHONE.drop / PHONE.slope;
    const f = (out: number) => sillFall(PHONE.x0 - out, PHONE);
    const slope = (out: number, h: number) => (f(out + h) - f(out)) / h;
    for (let out = 0; out < run; out += 0.25) assert.ok(f(out + 0.25) >= f(out) - 1e-12, `monotone at ${out}`);
    const h = 1e-4;
    for (const u of [STRAIGHT_TO, LEVEL_AT]) {
      const at = u * run;
      near(slope(at - 2 * h, h), slope(at + h, h), 1e-2);
    }
    near(slope(LEVEL_AT * run + h, h), 0, 1e-6);
  });

  it("gives the depth a view needs", () => {
    near(sillDepth(393, PHONE), 70);
    assert.equal(sillDepth(834, PAD), 77);
  });

  it("outlines the edge from left to right, its level part and its ends", () => {
    for (const [w, s] of [
      [393, PHONE],
      [834, PAD],
    ] as const) {
      const pts = sillOutline(w, s);
      assert.deepEqual(pts[0], [0, s.y + sillFall(0, s)]);
      assert.deepEqual(pts[pts.length - 1], [w, s.y + sillFall(w, s)]);
      assert.ok(pts.some(([x, y]) => x === s.x0 && y === s.y));
      assert.ok(pts.some(([x, y]) => x === s.x1 && y === s.y));
      for (let i = 1; i < pts.length; i++) {
        assert.ok(pts[i][0] > pts[i - 1][0], `x rises at ${i}`);
        // Every corner on the edge itself.
        near(pts[i][1], s.y + sillFall(pts[i][0], s), 1e-9);
        // The curve in short steps.
        assert.ok(pts[i][0] - pts[i - 1][0] <= Math.max(3, s.x1 - s.x0), `step at ${i}`);
      }
    }
  });

  it("is a level line when the level part spans the view", () => {
    const flat: Sill = { y: 100, x0: 0, x1: 400, slope: 0.82, drop: 50 };
    assert.deepEqual(sillOutline(400, flat), [
      [0, 100],
      [400, 100],
    ]);
    assert.equal(sillDepth(400, flat), 0);
  });
});

// The game's edge over the PFD (PFD_SILL in pfd/PFD.tsx, in the display's
// design units: level at 104 between 144 and 856, a fall of 0.82 to 272),
// and the instruments it must keep clear of by 10 units or more: the
// speed tape's top, its target's digits above it, the compact FMA, the
// altitude tape's top and the V/S scale's top and its cut corner.
const PFD_SILL = { y: 104, x0: 144, x1: 856, slope: 0.82, bottom: 272 };
type Keep = { x0: number; x1: number; top: (x: number) => number; what: string };
const KEEP: Keep[] = [
  { x0: 21, x1: 147, top: () => 253, what: "the speed tape's top" },
  { x0: 57, x1: 111, top: () => 225, what: "the speed target's digits" },
  { x0: 150, x1: 850, top: () => 114, what: "the FMA" },
  { x0: 744, x1: 826, top: () => 238, what: "the altitude tape's top" },
  { x0: 906, x1: 941, top: () => 185, what: "the V/S scale's top" },
  { x0: 941, x1: 970, top: (x) => 185 + ((x - 941) * 80) / 29, what: "the V/S scale's cut corner" },
];

// The sill as the game screen builds it for a PFD of scale k, `left` in
// from the view's left edge, its top at boxTop.
function gameSill(k: number, left: number, boxTop: number): Sill {
  return {
    y: boxTop + PFD_SILL.y * k,
    x0: left + PFD_SILL.x0 * k,
    x1: left + PFD_SILL.x1 * k,
    slope: PFD_SILL.slope,
    drop: (PFD_SILL.bottom - PFD_SILL.y) * k,
  };
}

describe("the game's edge over the PFD", () => {
  // A 393 pt iPhone in portrait (the PFD 333 pt square, 30 pt in, its box
  // 225 pt down), and in landscape (a 316 pt PFD in the middle of 852).
  const layouts = [
    { name: "portrait", k: 0.333, left: 30, boxTop: 225 },
    { name: "landscape", k: 0.316, left: 268, boxTop: 74 },
  ];
  for (const l of layouts) {
    it(`keeps 10 units clear of the instruments in ${l.name}`, () => {
      const s = gameSill(l.k, l.left, l.boxTop);
      for (const keep of KEEP) {
        for (let x = keep.x0; x <= keep.x1; x += 0.5) {
          const edge = (s.y + sillFall(l.left + x * l.k, s) - l.boxTop) / l.k; // design units
          assert.ok(edge <= keep.top(x) - 10 + 1e-6, `${keep.what} at ${x}: the edge at ${edge.toFixed(1)}, it at ${keep.top(x).toFixed(1)}`);
        }
      }
    });
  }
});
