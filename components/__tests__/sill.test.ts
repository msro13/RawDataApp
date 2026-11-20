// The windshield's lower edge (components/flightgame/outside/sill.ts): the
// glareshield's, level just above the PFD's FMA and easing down at the
// sides (decided 20 Nov 2026, the user: "A320 glareshield"); pure geometry
// shared by the scene's clip and the game screen's layout.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SHOULDER, shoulderFall, sillDepth, sillFall, sillOutline, type Sill } from "../flightgame/outside/sill";

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≈ ${b}`);

// The edge as the game draws it over a PFD of scale k (PFD_SILL in
// pfd/PFD.tsx): CROWN design units down from the box's top, level for FLAT
// either side of the PFD's middle (one display), or over a pair to 28 units
// inside their outer edges; the shoulders gentle in portrait, quicker in
// landscape, where the controls' top is 272 units down.
const CROWN = 106;
const FLAT = 360;
const BOTTOM = 272;
function gameSill(o: { k: number; left: number; boxTop: number; pair?: boolean; landscape?: boolean; drop: number }): Sill {
  const rowW = (o.pair ? 2000 : 1000) * o.k;
  return {
    y: o.boxTop + CROWN * o.k,
    cx: o.left + rowW / 2,
    flat: o.pair ? rowW / 2 - 28 * o.k : FLAT * o.k,
    k: o.k,
    drop: o.drop * o.k,
    shoulder: o.landscape ? SHOULDER.landscape : SHOULDER.portrait,
  };
}
// A 393 pt iPhone in portrait (the PFD 333 pt square, 30 pt in, its box
// 225 pt down); a 430 pt one (the user's: the PFD 430 pt across, 172 pt
// down); a phone in landscape (a 266 pt PFD 293 pt in, 87 pt down); an
// 834 pt iPad in portrait, the PFD and the ND 417 pt squares, 259 pt down.
const PHONE = gameSill({ k: 0.333, left: 30, boxTop: 225, drop: 400 });
const PHONE_430 = gameSill({ k: 0.43, left: 0, boxTop: 172, drop: 400 });
const LANDSCAPE = gameSill({ k: 0.266, left: 293, boxTop: 87, landscape: true, drop: BOTTOM - CROWN });
const IPAD = gameSill({ k: 0.417, left: 0, boxTop: 259, pair: true, drop: 400 });

describe("the glareshield's shoulder", () => {
  it("starts level and bends smoothly into its slope", () => {
    for (const sh of [SHOULDER.portrait, SHOULDER.landscape]) {
      assert.equal(shoulderFall(0, sh), 0);
      const slope = (d: number) => shoulderFall(d + 0.5, sh) - shoulderFall(d - 0.5, sh);
      assert.ok(slope(1) < 0.02);
      for (let d = 5; d < 1000; d += 5) {
        assert.ok(slope(d) > slope(d - 5), `steeper at ${d}`);
        assert.ok(slope(d) < sh.slope, `never beyond its slope at ${d}`);
      }
    }
  });

  it("is quicker in landscape, where it meets the controls", () => {
    for (const d of [40, 100, 150]) assert.ok(shoulderFall(d, SHOULDER.landscape) > shoulderFall(d, SHOULDER.portrait));
  });
});

describe("the windshield's edge", () => {
  it("runs level over the FMA, highest there, the same either side, deeper outwards", () => {
    for (const x of [PHONE.cx - PHONE.flat, PHONE.cx - 50, PHONE.cx, PHONE.cx + PHONE.flat]) assert.equal(sillFall(x, PHONE), 0);
    for (const dx of [130, 150, 166]) near(sillFall(PHONE.cx - dx, PHONE), sillFall(PHONE.cx + dx, PHONE), 1e-9);
    for (let x = PHONE.cx; x < 393; x += 2) assert.ok(sillFall(x + 2, PHONE) >= sillFall(x, PHONE));
    assert.ok(sillFall(392, PHONE) > 0);
  });

  it("over a pair of displays runs level, then falls", () => {
    for (const x of [30, 200, 417, 600, 800]) assert.equal(sillFall(x, IPAD), 0);
    assert.ok(sillFall(2, IPAD) > 0);
  });

  it("eases into its drop with no corner, and no deeper", () => {
    const f = (x: number) => sillFall(x, LANDSCAPE);
    for (let x = LANDSCAPE.cx; x < 852; x += 0.5) {
      assert.ok(f(x) <= LANDSCAPE.drop + 1e-9);
      const e = Math.max(0, Math.abs(x - LANDSCAPE.cx) - LANDSCAPE.flat);
      assert.ok(f(x) <= LANDSCAPE.k * shoulderFall(e / LANDSCAPE.k, LANDSCAPE.shoulder) + 1e-9, "never below the shoulder");
    }
    near(f(852), LANDSCAPE.drop);
    // The slope runs smoothly to nothing: the landscape shoulder, steeper
    // than the old arch, meets the drop in a bend of about 40 pt's radius.
    let last = Infinity;
    for (let x = LANDSCAPE.cx + LANDSCAPE.flat; x < 852; x += 0.5) {
      const s = (f(x + 0.25) - f(x - 0.25)) / 0.5;
      assert.ok(s >= -1e-9 && (last === Infinity || Math.abs(s - last) < 0.08), `at ${x}: ${s} after ${last}`);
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
        // The shoulders in short steps; the level part in one.
        const level = pts[i][1] === s.y && pts[i - 1][1] === s.y;
        assert.ok(level || pts[i][0] - pts[i - 1][0] <= 3 + 1e-9, `step at ${i}`);
      }
    }
  });
});

// The instruments the edge must keep clear of, in the PFD's design units:
// the whole compact FMA (its dividers from 114), the speed tape's top, the
// altitude tape's top and the vertical speed scale's top.
type Keep = { x0: number; x1: number; top: number; what: string };
const KEEP: Keep[] = [
  { x0: 150, x1: 850, top: 114, what: "the FMA's top" },
  { x0: 21, x1: 147, top: 253, what: "the speed tape's top" },
  { x0: 744, x1: 826, top: 238, what: "the altitude tape's top" },
  { x0: 906, x1: 941, top: 185, what: "the V/S scale's top" },
];

describe("the edge over the PFD", () => {
  const layouts = [
    { name: "a 393 pt phone in portrait", s: PHONE, left: 30, boxTop: 225 },
    { name: "a 430 pt phone in portrait", s: PHONE_430, left: 0, boxTop: 172 },
    { name: "a phone in landscape", s: LANDSCAPE, left: 293, boxTop: 87 },
    { name: "an iPad's pair", s: IPAD, left: 0, boxTop: 259 },
  ];
  const down = (l: (typeof layouts)[number], x: number) => (l.s.y + sillFall(l.left + x * l.s.k, l.s) - l.boxTop) / l.s.k;
  for (const l of layouts) {
    it(`keeps clear of the instruments, ${l.name}`, () => {
      for (const keep of KEEP) {
        for (let x = keep.x0; x <= keep.x1; x += 0.5) {
          const edge = down(l, x);
          assert.ok(edge <= keep.top - 1 + 1e-6, `${keep.what} at ${x}: the edge at ${edge.toFixed(1)}, it at ${keep.top}`);
        }
      }
    });
  }

  it("as sketched on the user's 430 pt phone: level 8 units above the FMA, about 55 down at the screen's edges", () => {
    const l = layouts[1];
    for (const x of [150, 500, 850]) near(down(l, x), CROWN, 1e-6);
    for (const x of [0, 1000]) assert.ok(Math.abs(down(l, x) - (CROWN + 55)) < 5, `${down(l, x).toFixed(1)} at ${x}`);
  });

  it("in landscape meets the controls' top just beyond the PFD's sides, as before", () => {
    const l = layouts[2];
    for (const x of [-60, 1060]) near(down(l, x), BOTTOM, 0.01);
    for (const x of [0, 1000]) assert.ok(down(l, x) < BOTTOM - 20);
  });
});
