// The FCU on the glareshield's layout (components/flightgame/fcu/glareshield.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ALT_STEP,
  BUTTONS,
  GS_CAP,
  GS_H,
  GS_W,
  inPart,
  PART,
  PART_BUTTONS,
  PART_KNOBS,
  partWidth,
  pbRect,
  ROW,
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

const controls = (part: GsPart): [string, Rect][] => [
  ...PART_KNOBS[part].map((k): [string, Rect] => [k, WINDOWS[k]]),
  ...PART_BUTTONS[part].map((b): [string, Rect] => [b, pbRect(b)]),
  ...(part === "left" ? [] : [["ALT_STEP", ALT_STEP] as [string, Rect]]),
];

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

test("the pushbuttons sit in their row, under their windows as on the A320", () => {
  for (const b of ["LOC", "AP1", "AP2", "ATHR", "EXPED", "APPR"] as const) {
    const r = pbRect(b);
    assert.ok(r.y > ROW.win.y + ROW.win.h, `${b} under the windows`);
  }
  const centre = (r: Rect) => r.x + r.w / 2;
  assert.ok(Math.abs(BUTTONS.LOC.cx - centre(WINDOWS.HDG)) < 1);
  assert.ok(Math.abs(BUTTONS.APPR.cx - centre(WINDOWS.VS)) < 1);
  assert.ok(BUTTONS.AP1.cx < BUTTONS.AP2.cx && BUTTONS.AP2.cx < BUTTONS.ATHR.cx);
  for (const x of SEPARATORS) assert.ok(x > SECTION.HDG.x1 - 1 && x < SECTION.ALT.x0 + 1);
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
