// The FCU on the glareshield's layout (components/flightgame/fcu/glareshield.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BUTTONS,
  controlRects,
  GS_CAP,
  GS_H,
  GS_W,
  inPart,
  PART,
  PART_KNOBS,
  partWidth,
  pbRect,
  ROW,
  touchSlop,
  SECTION,
  SEPARATORS,
  stripHeight,
  gsScale,
  WINDOWS,
  type GsPart,
  type Rect,
} from "@/components/flightgame/fcu/glareshield";
import { shoulderFall, shoulderReach, SHOULDER } from "@/components/flightgame/outside/sill";

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const PARTS: GsPart[] = ["all", "left", "right"];

const controls = controlRects;

test("every control lies inside the panel and its part", () => {
  for (const part of PARTS) {
    for (const [name, r] of controls(part)) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= GS_W && r.y + r.h <= GS_H, `${name} inside the panel`);
      assert.ok(inPart(part, r), `${name} inside the ${part} part`);
    }
  }
});

test("no two controls overlap, and each keeps a gap from the others", () => {
  const all = controls("all");
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, ra] = all[i];
      const [b, rb] = all[j];
      const grown = { x: ra.x - 4, y: ra.y - 4, w: ra.w + 8, h: ra.h + 8 };
      assert.ok(!overlap(grown, rb), `${a} and ${b} apart`);
    }
  }
});

test("the halves hold every control of the whole FCU between them, once", () => {
  const halves = [...controls("left"), ...controls("right")].map(([n]) => n).sort();
  assert.deepEqual(halves, controls("all").map(([n]) => n).sort());
  assert.equal(partWidth("left") + partWidth("right") > GS_W, true); // they share the margin round MID/ALT
  assert.equal(PART.left.x1 > SECTION.MID.x1 && PART.right.x0 < SECTION.ALT.x0, true);
});

test("the pushbuttons sit where the A320's do", () => {
  for (const b of ["SPD_MACH", "LOC", "AP1", "AP2", "ATHR", "METRIC", "EXPED", "APPR"] as const) {
    const r = pbRect(b);
    assert.ok(r.y > ROW.win.y + ROW.win.h, `${b} under the windows`);
  }
  const centre = (r: Rect) => r.x + r.w / 2;
  // LOC, EXPED and APPR under their windows, along the foot with A/THR.
  assert.ok(Math.abs(BUTTONS.LOC.cx - centre(WINDOWS.HDG)) < 1);
  assert.ok(Math.abs(BUTTONS.EXPED.cx - centre(WINDOWS.ALT)) < 1);
  assert.ok(Math.abs(BUTTONS.APPR.cx - centre(WINDOWS.VS)) < 1);
  for (const b of ["LOC", "EXPED", "APPR"] as const) assert.equal(BUTTONS[b].cy, BUTTONS.ATHR.cy);
  // AP1 and AP2 side by side under the HDG-V/S/TRK-FPA pushbutton, A/THR
  // under them, between them.
  assert.ok(BUTTONS.AP1.cx < BUTTONS.TRK_FPA.cx && BUTTONS.TRK_FPA.cx < BUTTONS.AP2.cx);
  assert.equal(BUTTONS.AP1.cy, BUTTONS.AP2.cy);
  assert.ok(BUTTONS.TRK_FPA.cy < BUTTONS.AP1.cy && BUTTONS.AP1.cy < BUTTONS.ATHR.cy);
  assert.ok(Math.abs(BUTTONS.ATHR.cx - (BUTTONS.AP1.cx + BUTTONS.AP2.cx) / 2) < 1);
  // The round SPD MACH and METRIC ALT pushbuttons level with AP1 and AP2.
  assert.equal(BUTTONS.SPD_MACH.cy, BUTTONS.AP1.cy);
  assert.equal(BUTTONS.METRIC.cy, BUTTONS.AP1.cy);
  for (const x of SEPARATORS) assert.ok(x > SECTION.HDG.x1 - 1 && x < SECTION.ALT.x0 + 1);
});

test("the touches round the pushbuttons never reach another control's", () => {
  for (const part of PARTS) {
    const touch = controlRects(part)
      .filter(([n]) => !PART_KNOBS[part].includes(n as never))
      .map(([n, r]): [string, Rect] => {
        const t = touchSlop(part, n as Parameters<typeof touchSlop>[1]);
        assert.ok(t.top >= 0 && t.bottom >= 0 && t.left >= 0 && t.right >= 0, `${n}'s touches outward`);
        return [n, { x: r.x - t.left, y: r.y - t.top, w: r.w + t.left + t.right, h: r.h + t.top + t.bottom }];
      });
    for (let i = 0; i < touch.length; i++) {
      for (const k of PART_KNOBS[part]) assert.ok(!overlap(touch[i][1], WINDOWS[k]), `${touch[i][0]} off ${k}'s window`);
      for (let j = i + 1; j < touch.length; j++) {
        assert.ok(!overlap(touch[i][1], touch[j][1]), `${touch[i][0]} and ${touch[j][0]}'s touches apart (${part})`);
      }
    }
  }
  // AP1 and AP2 split the gap between them.
  const ap1 = touchSlop("all", "AP1");
  const ap2 = touchSlop("all", "AP2");
  assert.ok(Math.abs(ap1.right - ap2.left) < 1e-9);
  assert.ok(Math.abs(pbRect("AP1").x + pbRect("AP1").w + ap1.right - (pbRect("AP2").x - ap2.left)) < 1e-9);
});

test("the scale fits the room and its cap, and the strip is whole points", () => {
  const s = gsScale("all", 314, 100, GS_CAP.phone);
  assert.ok(Math.abs(s * GS_W - 314) < 1e-9);
  assert.equal(gsScale("left", 1000, 1000, GS_CAP.phone), GS_CAP.phone);
  assert.ok(gsScale("all", 1000, 50, 1) * GS_H <= 50 + 1e-9);
  assert.equal(stripHeight(0), 0);
  assert.equal(Number.isInteger(stripHeight(s)), true);
});

test("shoulderReach undoes shoulderFall", () => {
  for (const sh of [SHOULDER.portrait, SHOULDER.landscape]) {
    for (const f of [0.5, 5, 20, 80]) assert.ok(Math.abs(shoulderFall(shoulderReach(f, sh), sh) - f) < 1e-9);
  }
  assert.equal(shoulderReach(0, SHOULDER.portrait), 0);
});
