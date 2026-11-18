// The windshield's lower edge (components/flightgame/outside/sill.ts): the
// glareshield's arch, pure geometry shared by the scene's clip and the game
// screen's layout.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { archFall, sillDepth, sillFall, sillOutline, type Sill } from "../flightgame/outside/sill";

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≈ ${b}`);

// The arch as the game draws it over a PFD of scale k: 
// 119 design units down from the box's top, over the PFD's middle (one
// display), or level over a pair to 28 units inside their outer edges.
const CROWN = 119;
function gameSill(o: { k: number; left: number; boxTop: number; pair?: boolean; drop: number }): Sill {
  const rowW = (o.pair ? 2000 : 1000) * o.k;
  return {
    y: o.boxTop + CROWN * o.k,
    cx: o.left + rowW / 2,
    flat: o.pair ? rowW / 2 - 28 * o.k : 0,
    k: o.k,
    drop: o.drop * o.k,
  };
}
// A 393 pt iPhone in portrait (the PFD 333 pt square, 30 pt in, its box
// 225 pt down) and in landscape (a 266 pt PFD 293 pt in, 87 pt down, the
// controls 272 units below its top); an 834 pt iPad in portrait, the PFD and
// the ND 417 pt squares, 259 pt down.
const PHONE = gameSill({ k: 0.333, left: 30, boxTop: 225, drop: 400 });
const LANDSCAPE = gameSill({ k: 0.266, left: 293, boxTop: 87, drop: 272 - CROWN });
const IPAD = gameSill({ k: 0.417, left: 0, boxTop: 259, pair: true, drop: 400 });

describe("the glareshield's arch", () => {
  it("is round at its top and nearly straight on its sides, through the user's drawing", () => {
    assert.equal(archFall(0), 0);
    // The drawing (design units below the top, d out from it): 31 at 200,
    // 64 at 300, 84 at 350, 126 at 450, 147 at 500.
    for (const [d, drawn] of [
      [200, 31],
      [300, 64],
      [350, 84],
      [450, 126],
      [500, 147],
    ]) {
      assert.ok(Math.abs(archFall(d) - drawn) <= 9, `${d}: ${archFall(d).toFixed(1)} vs ${drawn}`);
    }
    // Its slope grows from nothing, towards 0.43 over the PFD, then faster.
    const slope = (d: number) => (archFall(d + 1) - archFall(d - 1)) / 2;
    assert.ok(slope(10) < 0.03);
    for (let d = 20; d < 1000; d += 20) assert.ok(slope(d) > slope(d - 20), `steeper at ${d}`);
    for (let d = 20; d <= 460; d += 20) assert.ok(slope(d) < 0.4325);
  });

  it("is highest at its top, the same either side, deeper outwards", () => {
    assert.equal(sillFall(PHONE.cx, PHONE), 0);
    for (const dx of [20, 80, 150]) near(sillFall(PHONE.cx - dx, PHONE), sillFall(PHONE.cx + dx, PHONE), 1e-9);
    for (let x = PHONE.cx; x < 393; x += 2) assert.ok(sillFall(x + 2, PHONE) >= sillFall(x, PHONE));
  });

  it("over a pair of displays runs level, then falls as the arch", () => {
    for (const x of [30, 200, 417, 600, 800]) assert.equal(sillFall(x, IPAD), 0);
    assert.ok(sillFall(2, IPAD) > 0);
  });

  it("eases into its drop with no corner, and no deeper", () => {
    const f = (x: number) => sillFall(x, LANDSCAPE);
    for (let x = LANDSCAPE.cx; x < 852; x += 0.5) {
      assert.ok(f(x) <= LANDSCAPE.drop + 1e-9);
      assert.ok(f(x) <= LANDSCAPE.k * archFall((x - LANDSCAPE.cx) / LANDSCAPE.k) + 1e-9, "never below the arch");
    }
    near(f(852), LANDSCAPE.drop);
    // The slope runs smoothly to nothing.
    let last = Infinity;
    for (let x = LANDSCAPE.cx + 100; x < 852; x += 0.5) {
      const s = (f(x + 0.25) - f(x - 0.25)) / 0.5;
      assert.ok(s >= -1e-9 && (last === Infinity || Math.abs(s - last) < 0.05), `at ${x}: ${s} after ${last}`);
      last = s;
    }
  });

  it("gives the depth a view needs", () => {
    near(sillDepth(393, PHONE), Math.max(sillFall(0, PHONE), sillFall(393, PHONE)));
    near(sillDepth(852, LANDSCAPE), LANDSCAPE.drop);
  });

  it("outlines the edge from left to right in short steps, on the edge", () => {
    for (const [w, s] of [
      [393, PHONE],
      [852, LANDSCAPE],
      [834, IPAD],
    ] as const) {
      const pts = sillOutline(w, s);
      assert.deepEqual(pts[0], [0, s.y + sillFall(0, s)]);
      assert.deepEqual(pts[pts.length - 1], [w, s.y + sillFall(w, s)]);
      for (let i = 1; i < pts.length; i++) {
        assert.ok(pts[i][0] > pts[i - 1][0], `x rises at ${i}`);
        near(pts[i][1], s.y + sillFall(pts[i][0], s), 1e-9);
        // The curve in short steps; the level part in one.
        const level = pts[i][1] === s.y && pts[i - 1][1] === s.y;
        assert.ok(level || pts[i][0] - pts[i - 1][0] <= 3 + 1e-9, `step at ${i}`);
      }
    }
  });
});

// The instruments the arch must keep clear of, in the PFD's design units:
// the speed tape's top and the compact FMA's middle column (its outer
// columns, and the vertical speed scale's top, are behind it, as the user
// drew it), the altitude tape's top. Over a pair, the whole FMA and the
// V/S scale.
type Keep = { x0: number; x1: number; top: number; what: string };
const KEEP: Keep[] = [
  { x0: 21, x1: 147, top: 253, what: "the speed tape's top" },
  { x0: 448, x1: 552, top: 123.5, what: "the FMA's middle column's top line" },
  { x0: 744, x1: 826, top: 238, what: "the altitude tape's top" },
];
const KEEP_PAIR: Keep[] = [
  ...KEEP,
  { x0: 150, x1: 850, top: 123.5, what: "the FMA's top line" },
  { x0: 906, x1: 941, top: 185, what: "the V/S scale's top" },
];

describe("the arch over the PFD", () => {
  const layouts = [
    { name: "a phone in portrait", s: PHONE, left: 30, boxTop: 225, keep: KEEP, clear: 1 },
    { name: "a phone in landscape", s: LANDSCAPE, left: 293, boxTop: 87, keep: KEEP, clear: 1 },
    { name: "an iPad's pair", s: IPAD, left: 0, boxTop: 259, keep: KEEP_PAIR, clear: 1 },
  ];
  for (const l of layouts) {
    it(`keeps clear of the instruments, ${l.name}`, () => {
      for (const keep of l.keep) {
        for (let x = keep.x0; x <= keep.x1; x += 0.5) {
          const edge = (l.s.y + sillFall(l.left + x * l.s.k, l.s) - l.boxTop) / l.s.k; // design units
          assert.ok(edge <= keep.top - l.clear + 1e-6, `${keep.what} at ${x}: the edge at ${edge.toFixed(1)}, it at ${keep.top}`);
        }
      }
    });
  }

  it("follows the user's drawing over the phone's PFD: about 214 units down over its left end, 311 at the screen's edge", () => {
    // Measured from the drawing on an iPhone 14 (390 pt): the PFD 334 pt
    // square, 28 pt in.
    const s = gameSill({ k: 0.334, left: 28, boxTop: 214, drop: 400 });
    const down = (x: number) => (s.y + sillFall(28 + x * 0.334, s) - 214) / 0.334;
    assert.ok(Math.abs(down(144) - 214) < 13, `${down(144).toFixed(0)}`);
    assert.ok(Math.abs(down(856) - 197) < 12, `${down(856).toFixed(0)}`);
    assert.ok(Math.abs(down(-84) - 311) < 20, `${down(-84).toFixed(0)}`);
  });
});
