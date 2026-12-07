// The ND's EFIS panel and the levers' captions fit where they are drawn
// (7 Dec 2026, the user: in landscape the FD and LS pushbuttons lay over
// the knobs, and "GEAR UP" and "FLAPS 0" showed as "GEAR…" and "FLAP…").
// components/flightgame/nd/efisLayout.ts, controls/captionFit.ts.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ADVANCE, captionFit, MIN_PT } from "../flightgame/controls/captionFit";
import { BUTTON_GAP, D_MIN, efisLayout, knobExtent, MIN_GAP, PAD_X, pushButtonW } from "../flightgame/nd/efisLayout";

// The game's knobs (GameNavDisplay.tsx and EfisPanel.tsx).
const MODES = ["LS", "NAV", "ARC"];
const MODE_ANGLES = [-90, 0, 45];
const RANGES = ["2.5", "5", "10", "20", "40"];
const RANGE_ANGLES = [-90, -45, 0, 45, 90];

const layout = (w: number, h: number, optional = true) => efisLayout(w, h, MODES, MODE_ANGLES, RANGES, RANGE_ANGLES, optional);
// The room the panel's parts take, side to side.
const taken = (w: number, h: number, optional = true) => {
  const l = layout(w, h, optional);
  const knobs = knobExtent(l.d, MODES, MODE_ANGLES, true).width + knobExtent(l.d, RANGES, RANGE_ANGLES, false).width;
  return { ...l, used: 2 * PAD_X + knobs + (l.buttons ? 2 * pushButtonW(l.pb) + BUTTON_GAP + 2 * MIN_GAP : MIN_GAP) };
};

describe("the ND's EFIS panel", () => {
  it("never overlaps: the knobs and the pushbuttons fit any width the game gives it", () => {
    for (let w = 150; w <= 520; w += 5) {
      for (const h of [50, 60, 70, 80, 92]) {
        const t = taken(w, h);
        assert.ok(t.used <= w || t.d === D_MIN, `${w} × ${h}: ${t.used.toFixed(1)} used`);
      }
    }
  });

  it("in a phone's landscape the FD and LS make way (they are at the FCU's ends) and the knobs keep their size", () => {
    const t = taken(190, 50);
    assert.equal(t.buttons, false);
    assert.equal(t.d, layout(400, 50).d, "the size the height allows");
    assert.ok(t.used <= 190);
  });

  it("with room, as before: both knobs, FD and LS", () => {
    const portrait = taken(390, 80);
    assert.equal(portrait.buttons, true);
    assert.equal(portrait.d, 44);
    const ipad = taken(300, 70);
    assert.equal(ipad.buttons, true);
    assert.ok(ipad.d >= 28 && ipad.used <= 300, `iPad landscape: ${ipad.d}`);
  });

  it("keeps the pushbuttons where they are the only ones, smaller knobs instead", () => {
    const t = taken(260, 70, false);
    assert.equal(t.buttons, true);
    assert.ok(t.used <= 260 || t.d === D_MIN);
  });
});

describe("the levers' captions", () => {
  const drawn = (text: string, width: number) => {
    const f = captionFit(text, width);
    return text.length * (ADVANCE * f.fontSize + f.spacing) + 2 * f.pad;
  };

  it("keep their 11 pt where the lever is wide enough", () => {
    assert.equal(captionFit("GEAR UP", 120).fontSize, 11);
    assert.equal(captionFit("FLAPS FULL", 200).fontSize, 11);
  });

  it("are never cut: smaller to fit a narrow lever, down to 7 pt", () => {
    for (const text of ["GEAR UP", "GEAR DN", "FLAPS 0", "FLAPS FULL", "ARMED", "RET", "1/2"]) {
      for (let w = 40; w <= 120; w += 1) {
        const f = captionFit(text, w);
        assert.ok(drawn(text, w) <= w + 1e-9 || f.fontSize === MIN_PT, `${text} in ${w}: ${f.fontSize} pt`);
      }
    }
    // A phone's landscape lever (61 pt on a 932 × 430 iPhone).
    assert.ok(captionFit("FLAPS FULL", 61).fontSize >= 8);
    assert.equal(captionFit("GEAR UP", 61).fontSize, 11, "GEAR UP keeps 11 pt, its padding tighter");
  });
});
