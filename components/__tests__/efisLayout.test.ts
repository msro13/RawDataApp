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

import { ADVANCE, captionFit, captionFits, MIN_PT } from "../flightgame/controls/captionFit";
import { flapsArt } from "../flightgame/controls/flapsArt";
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
    return text.length * (ADVANCE * f.fontSize + f.spacing) + 2 * f.pad + 2;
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

  it("say when they would be cut (FULL then stands for FLAPS FULL)", () => {
    assert.ok(captionFits("FLAPS 0", 50) && captionFits("GEAR DN", 48));
    assert.ok(!captionFits("FLAPS FULL", 50) && captionFits("FULL", 46));
    assert.ok(captionFits("FLAPS FULL", 120));
  });
});

describe("the flaps lever's gate", () => {
  it("is the poster's unless tall", () => {
    const f = flapsArt(50, 110);
    assert.deepEqual(f.art.frame, [20, 8, 230, 340]);
    assert.equal(f.warp, undefined);
    assert.equal(f.gateY(0), 63);
    assert.equal(f.gateY(4), 302);
  });

  it("tall, fills a box of the speedbrake's shape, its marks on the plate's", () => {
    const f = flapsArt(50, 110, true);
    const [x0, y0, x1, y1] = f.art.frame;
    assert.ok(Math.abs((y1 - y0) / (x1 - x0) - 110 / 50) < 1e-9);
    assert.equal(f.gateY(0), f.at(63));
    assert.ok(Math.abs(f.gateY(4) - f.at(302)) < 1e-9);
    for (let n = 1; n <= 4; n++) assert.ok(Math.abs(f.gateY(n) - f.gateY(n - 1) - (f.gateY(4) - f.gateY(0)) / 4) < 1e-9);
  });

  it("keeps its plate's bands in order at any height", () => {
    for (const h of [20, 80, 110, 200, 1000]) {
      const f = flapsArt(50, h, true);
      const knots = [[0, 0], ...(f.warp ?? []), [f.art.h, f.art.h]];
      for (let i = 1; i < knots.length; i++) assert.ok(knots[i][0] > knots[i - 1][0] && knots[i][1] > knots[i - 1][1], `${h}`);
    }
  });
});
