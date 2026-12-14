// The FCU on the glareshield's layout (components/flightgame/fcu/glareshield.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import {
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
  partWidth,
  pbRect,
  ROW,
  touchSlop,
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
const inside = (r: Rect, o: Rect) => r.x >= o.x && r.y >= o.y && r.x + r.w <= o.x + o.w && r.y + r.h <= o.y + o.h;

test("every control lies inside the panel and its part", () => {
  for (const part of PARTS) {
    for (const [name, r] of controls(part)) {
      assert.ok(r.x >= -END && r.y >= 0 && r.x + r.w <= GS_W + END && r.y + r.h <= GS_H, `${name} inside the panel`);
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
  assert.equal(partWidth("left") + partWidth("right") > GS_W, true); // they share the margin between the middle and ALT
  assert.ok(inPart("left", LCD.left) && inPart("right", LCD.right));
});

test("the FCU is laid out as the user's picture of 14 Dec 2026", () => {
  const centre = (r: Rect) => r.x + r.w / 2;
  // Each knob under its own half of a window, the halves side by side.
  for (const k of ["SPD", "HDG", "ALT", "VS"] as const) {
    const w = WINDOWS[k];
    assert.ok(KNOBS[k].cx > w.x && KNOBS[k].cx < w.x + w.w, `${k}'s knob under its window`);
    assert.ok(knobRect(k).y > w.y + w.h, `${k}'s knob below its window`);
  }
  for (const [k, lcd] of [["SPD", LCD.left], ["HDG", LCD.left], ["ALT", LCD.right], ["VS", LCD.right]] as const) {
    assert.ok(inside(WINDOWS[k], lcd), `${k}'s half in its window`);
  }
  // LOC, ALT (EXPED's place) and APPR under the heading, altitude and V/S
  // knobs, along the foot with A/THR.
  assert.ok(Math.abs(BUTTONS.LOC.cx - KNOBS.HDG.cx) < 1);
  assert.ok(Math.abs(BUTTONS.EXPED.cx - KNOBS.ALT.cx) < 1);
  assert.ok(Math.abs(BUTTONS.APPR.cx - KNOBS.VS.cx) < 1);
  for (const b of ["LOC", "EXPED", "APPR"] as const) assert.equal(BUTTONS[b].cy, BUTTONS.ATHR.cy);
  // The middle column between the windows: HDG-V/S/TRK-FPA, FD, AP1 and
  // AP2 side by side, A/THR.
  for (const b of ["TRK_FPA", "FD", "ATHR"] as const) {
    assert.ok(pbRect(b).x > LCD.left.x + LCD.left.w && pbRect(b).x + pbRect(b).w < LCD.right.x, `${b} between the windows`);
  }
  assert.ok(BUTTONS.TRK_FPA.cy < BUTTONS.FD.cy && BUTTONS.FD.cy < BUTTONS.AP1.cy && BUTTONS.AP1.cy < BUTTONS.ATHR.cy);
  assert.equal(BUTTONS.AP1.cy, BUTTONS.AP2.cy);
  assert.ok(Math.abs(BUTTONS.FD.cx - (BUTTONS.AP1.cx + BUTTONS.AP2.cx) / 2) < 1);
  assert.ok(Math.abs(BUTTONS.ATHR.cx - BUTTONS.FD.cx) < 1);
  assert.ok(Math.abs(BUTTONS.TRK_FPA.cx - centre(pbRect("FD"))) < 1);
  // The round pushbuttons over the windows.
  for (const b of ["SPD_MACH", "METRIC"] as const) assert.ok(pbRect(b).y + pbRect(b).h < ROW.win.y, `${b} over the windows`);
});

test("the touches round the pushbuttons never reach another control's", () => {
  for (const part of PARTS) {
    const touch = controlRects(part)
      .filter(([n]) => !PART_KNOBS[part].some((k) => n === k || n === `${k}_KNOB`))
      .map(([n, r]): [string, Rect] => {
        const t = touchSlop(part, n as Parameters<typeof touchSlop>[1]);
        assert.ok(t.top >= 0 && t.bottom >= 0 && t.left >= 0 && t.right >= 0, `${n}'s touches outward`);
        return [n, { x: r.x - t.left, y: r.y - t.top, w: r.w + t.left + t.right, h: r.h + t.top + t.bottom }];
      });
    for (let i = 0; i < touch.length; i++) {
      for (const k of PART_KNOBS[part]) {
        assert.ok(!overlap(touch[i][1], WINDOWS[k]), `${touch[i][0]} off ${k}'s window`);
        assert.ok(!overlap(touch[i][1], knobRect(k)), `${touch[i][0]} off ${k}'s knob`);
      }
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
  assert.ok(Math.abs(s * (GS_W + 2 * END) - 314) < 1e-9, "the FCU and its ends");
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

test("the ends: MASTER WARN and LS left of the FCU, MASTER CAUT and LS right of it, in the halves' outer parts", () => {
  for (const b of END_BUTTONS) {
    const r = pbRect(b);
    const left = b === "MASTER_WARN" || b === "LS1";
    assert.ok(left ? r.x + r.w <= LCD.left.x : r.x >= LCD.right.x + LCD.right.w, `${b} beside the FCU`);
    assert.ok(inPart(left ? "left" : "right", r), `${b} in its half`);
  }
  // The lights level with the windows, LS with the knobs.
  assert.equal(BUTTONS.MASTER_WARN.cy, ROW.win.y + ROW.win.h / 2);
  assert.equal(BUTTONS.LS2.cy, ROW.knob.cy);
});

test("the ends' touches are as large as the FCU's own pushbuttons'", () => {
  // In points at a 393 pt phone's portrait scale (about 0.25): the whole
  // FCU's pushbuttons are under 44 pt there, as they were before the ends
  // (the panel is the aircraft's, whole); the ends are no harder to hit.
  const area = (b: Parameters<typeof pbRect>[0]) => {
    const r = pbRect(b);
    const u = touchSlop("all", b);
    return (r.w + u.left + u.right) * (r.h + u.top + u.bottom);
  };
  for (const b of END_BUTTONS) assert.ok(area(b) >= 0.9 * area("AP1"), `${b}: ${area(b)} vs AP1's ${area("AP1")}`);
});
