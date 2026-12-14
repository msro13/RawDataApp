// The FCU on the glareshield's layout (components/flightgame/fcu/glareshield.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ALT_STEPS,
  BUTTONS,
  controlRects,
  END,
  END_BUTTONS,
  GS_CAP,
  GS_H,
  GS_W,
  inPart,
  KNOBS,
  knobRect,
  LCD,
  PART_KNOBS,
  pbRect,
  ROW,
  SEPARATORS,
  partWidth,
  touchSlop,
  zoomFrame,
  zoomScale,
  ZOOM_MARGIN,
  stripHeight,
  gsScale,
  WINDOWS,
  type Rect,
} from "@/components/flightgame/fcu/glareshield";
import { shoulderFall, shoulderReach, SHOULDER } from "@/components/flightgame/outside/sill";

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (r: Rect, o: Rect) => r.x >= o.x && r.y >= o.y && r.x + r.w <= o.x + o.w && r.y + r.h <= o.y + o.h;
const controls = () => controlRects("all");
const isKnob = (n: string) => PART_KNOBS.all.some((k) => n === k || n === `${k}_KNOB`);

test("every control lies on the panel", () => {
  for (const [name, r] of controls()) {
    assert.ok(r.x >= -END && r.y >= 0 && r.x + r.w <= GS_W + END && r.y + r.h <= GS_H, `${name} inside the panel`);
    assert.ok(inPart("all", r), `${name} on the panel`);
  }
});

test("no two controls overlap, and each keeps a gap from the others", () => {
  const all = controls();
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, ra] = all[i];
      const [b, rb] = all[j];
      const grown = { x: ra.x - 4, y: ra.y - 4, w: ra.w + 8, h: ra.h + 8 };
      assert.ok(!overlap(grown, rb), `${a} and ${b} apart`);
    }
  }
});

test("the FCU is laid out as the user's photo of 14 Dec 2026", () => {
  // One strip of windows across the top, the knobs under their parts of it.
  assert.equal(LCD.left.y, LCD.right.y);
  assert.ok(LCD.left.x + LCD.left.w < LCD.right.x);
  for (const k of ["SPD", "HDG", "ALT", "VS"] as const) {
    const w = WINDOWS[k];
    assert.ok(inside(w, k === "SPD" || k === "HDG" ? LCD.left : LCD.right), `${k}'s part in its window`);
    assert.ok(knobRect(k).y > w.y + w.h, `${k}'s knob below the windows`);
    assert.equal(KNOBS[k].cy, ROW.knob.cy);
  }
  assert.ok(KNOBS.SPD.cx < KNOBS.HDG.cx && KNOBS.HDG.cx < KNOBS.ALT.cx && KNOBS.ALT.cx < KNOBS.VS.cx);
  // LOC, EXPED and APPR under the heading, altitude and V/S knobs.
  assert.ok(Math.abs(BUTTONS.LOC.cx - KNOBS.HDG.cx) < 1);
  assert.ok(Math.abs(BUTTONS.EXPED.cx - KNOBS.ALT.cx) < 1);
  assert.ok(Math.abs(BUTTONS.APPR.cx - KNOBS.VS.cx) < 10);
  // Between the white lines: HDG-V/S/TRK-FPA, AP1 and AP2 side by side,
  // A/THR under them.
  for (const b of ["TRK_FPA", "AP1", "AP2", "ATHR"] as const) {
    const r = pbRect(b);
    assert.ok(r.x > SEPARATORS[0] && r.x + r.w < SEPARATORS[1], `${b} between the lines`);
  }
  assert.ok(BUTTONS.TRK_FPA.cy < BUTTONS.AP1.cy && BUTTONS.AP1.cy < BUTTONS.ATHR.cy);
  assert.equal(BUTTONS.AP1.cy, BUTTONS.AP2.cy);
  assert.ok(Math.abs(BUTTONS.ATHR.cx - (BUTTONS.AP1.cx + BUTTONS.AP2.cx) / 2) < 1);
  // SPD MACH left of the speed knob, METRIC ALT between the altitude and
  // V/S knobs, 100 and 1000 over the altitude knob.
  assert.ok(pbRect("SPD_MACH").x + pbRect("SPD_MACH").w < knobRect("SPD").x);
  assert.ok(BUTTONS.METRIC.cx > KNOBS.ALT.cx && BUTTONS.METRIC.cx < KNOBS.VS.cx);
  for (const st of ["ALT_100", "ALT_1000"] as const) assert.ok(ALT_STEPS[st].y + ALT_STEPS[st].h <= knobRect("ALT").y);
  assert.ok(ALT_STEPS.ALT_100.x < KNOBS.ALT.cx && ALT_STEPS.ALT_1000.x > KNOBS.ALT.cx);
});

test("the touches round the pushbuttons never reach another control's", () => {
  const touch = controls()
    .filter(([n]) => !isKnob(n))
    .map(([n, r]): [string, Rect] => {
      const t = touchSlop("all", n as Parameters<typeof touchSlop>[1]);
      assert.ok(t.top >= 0 && t.bottom >= 0 && t.left >= 0 && t.right >= 0, `${n}'s touches outward`);
      return [n, { x: r.x - t.left, y: r.y - t.top, w: r.w + t.left + t.right, h: r.h + t.top + t.bottom }];
    });
  for (let i = 0; i < touch.length; i++) {
    for (const k of PART_KNOBS.all) {
      assert.ok(!overlap(touch[i][1], WINDOWS[k]), `${touch[i][0]} off ${k}'s window`);
      assert.ok(!overlap(touch[i][1], knobRect(k)), `${touch[i][0]} off ${k}'s knob`);
    }
    for (let j = i + 1; j < touch.length; j++) {
      assert.ok(!overlap(touch[i][1], touch[j][1]), `${touch[i][0]} and ${touch[j][0]}'s touches apart`);
    }
  }
  // AP1 and AP2 split the gap between them.
  const ap1 = touchSlop("all", "AP1");
  const ap2 = touchSlop("all", "AP2");
  assert.ok(Math.abs(ap1.right - ap2.left) < 1e-9);
});

test("the scale fits the room and its cap, and the strip is whole points", () => {
  const s = gsScale("all", 314, 1000, GS_CAP.phone);
  assert.ok(Math.abs(s * (GS_W + 2 * END) - 314) < 1e-9, "the FCU and its ends");
  assert.equal(gsScale("all", 10000, 10000, GS_CAP.phone), GS_CAP.phone);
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

test("the ends: MASTER WARN, FD1 and LS left of the FCU, MASTER CAUT, FD2 and LS right of it", () => {
  for (const b of END_BUTTONS) {
    const r = pbRect(b);
    const left = b === "MASTER_WARN" || b === "FD1" || b === "LS1";
    assert.ok(left ? r.x + r.w <= 0 : r.x >= GS_W, `${b} beside the FCU`);
  }
  assert.ok(BUTTONS.MASTER_WARN.cy < BUTTONS.FD1.cy && BUTTONS.FD1.cy < BUTTONS.LS1.cy);
  assert.equal(BUTTONS.FD2.cy, BUTTONS.FD1.cy);
});

test("the ends' touches are as large as the FCU's own pushbuttons'", () => {
  const area = (b: Parameters<typeof pbRect>[0]) => {
    const r = pbRect(b);
    const u = touchSlop("all", b);
    return (r.w + u.left + u.right) * (r.h + u.top + u.bottom);
  };
  for (const b of END_BUTTONS) assert.ok(area(b) >= 0.9 * area("AP1"), `${b}: ${area(b)} vs AP1's ${area("AP1")}`);
});

test("the close-up grows the FCU, keeps the tapped point where it was and stays on the screen", () => {
  // An iPhone's portrait: the panel 354 pt wide under the windshield's edge.
  const room = { width: 377, height: 844, top: 59 + 44, bottom: 34, left: 0, right: 0 };
  const s0 = 0.29;
  const from = { left: Math.round(377 / 2 - (partWidth("all") * s0) / 2), top: 300 };
  const s1 = zoomScale(s0, room);
  assert.ok(s1 >= 1.25 * s0 && s1 <= 2 * s0 + 1e-9, `scale ${s1}`);
  assert.ok(GS_H * s1 <= 0.5 * (room.height - room.top - room.bottom) + 1e-9);
  // Tapped in the middle: the middle stays in the middle.
  const mid = zoomFrame(from, s0, s1, room, (partWidth("all") * s0) / 2);
  assert.ok(Math.abs(mid.left + mid.w1 / 2 - (from.left + mid.w0 / 2)) < 1);
  // Wider than the screen: it pans, from edge to edge with the margin.
  assert.ok(mid.w1 > room.width);
  assert.equal(mid.maxLeft, ZOOM_MARGIN);
  assert.equal(mid.minLeft + mid.w1, room.width - ZOOM_MARGIN);
  // Tapped at the left end: that end shows, at the margin.
  const left = zoomFrame(from, s0, s1, room, 2);
  assert.equal(left.left, ZOOM_MARGIN);
  // Under the bar, over the home indicator.
  assert.ok(mid.top >= room.top + ZOOM_MARGIN && mid.top + mid.h1 <= room.height - room.bottom - ZOOM_MARGIN);
  // Narrow enough to fit: centred, not panning.
  const wide = { ...room, width: 2000 };
  const c = zoomFrame({ left: 800, top: 300 }, s0, s1, wide, 10);
  assert.equal(c.minLeft, c.maxLeft);
  assert.ok(Math.abs(c.left - (2000 - c.w1) / 2) < 1e-9);
});
