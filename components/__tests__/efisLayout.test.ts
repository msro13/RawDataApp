// The ND's EFIS panel and the levers' captions fit where they are drawn
// (7 Dec 2026, the user: in landscape the FD and LS pushbuttons lay over
// the knobs, and "GEAR UP" and "FLAPS 0" showed as "GEAR…" and "FLAP…";
// 14 Dec 2026, the user: FD and LS crossed out, the knobs one over the
// other left of an iPad's displays).
// components/flightgame/nd/efisLayout.ts, controls/captionFit.ts.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ADVANCE, captionFit, MIN_PT } from "../flightgame/controls/captionFit";
import { D_MIN, efisLayout, efisSize, knobExtent, MIN_GAP, modeAngles, PAD_X, rangeAngles } from "../flightgame/nd/efisLayout";

// The game's knobs (GameNavDisplay.tsx and EfisPanel.tsx).
const KNOBS = {
  modeLabels: ["LS", "NAV", "ARC"],
  modeAngles: modeAngles(3),
  rangeLabels: ["2.5", "5", "10", "20", "40"],
  rangeAngles: rangeAngles(5),
};

describe("the ND's EFIS panel", () => {
  it("keeps the aircraft's angles", () => {
    assert.deepEqual(KNOBS.modeAngles, [-90, 0, 45]);
    assert.deepEqual(KNOBS.rangeAngles, [-90, -45, 0, 45, 90]);
  });

  it("side by side, never overlaps: the knobs fit any width the game gives it", () => {
    for (let w = 150; w <= 520; w += 5) {
      for (const h of [50, 60, 70, 80, 92]) {
        const { d } = efisLayout(w, h, KNOBS);
        const used =
          2 * PAD_X +
          knobExtent(d, KNOBS.modeLabels, KNOBS.modeAngles, true).width +
          MIN_GAP +
          knobExtent(d, KNOBS.rangeLabels, KNOBS.rangeAngles, false).width;
        assert.ok(used <= w || d === D_MIN, `${w} × ${h}: ${used.toFixed(1)} used`);
        assert.ok(d <= Math.round((h - 5) / 1.72) || d === D_MIN, `${w} × ${h}: ${d} too tall`);
      }
    }
  });

  it("as large as the height allows where it is wide (a phone's portrait)", () => {
    assert.equal(efisLayout(390, 80, KNOBS).d, 44);
    assert.equal(efisLayout(190, 50, KNOBS).d, efisLayout(400, 50, KNOBS).d, "a phone's landscape: the height's");
  });

  it("stacked, the larger knob that fits both ways", () => {
    for (let w = 80; w <= 160; w += 4) {
      for (let h = 90; h <= 260; h += 10) {
        const { d } = efisLayout(w, h, KNOBS, true);
        const s = efisSize(d, KNOBS, true);
        assert.ok((s.width <= w && s.height <= h) || d === D_MIN, `${w} × ${h}: ${d}`);
        const up = efisSize(d + 1, KNOBS, true);
        assert.ok(d === 46 || up.width > w || up.height > h, `${w} × ${h}: ${d} could be larger`);
      }
    }
    // An iPad's column (padLandscape.ts): 34 pt knobs, legends over 10 pt.
    assert.ok(efisLayout(112, 140, KNOBS, true).d >= 34);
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
