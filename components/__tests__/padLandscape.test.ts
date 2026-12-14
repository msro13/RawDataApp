// An iPad's landscape (14 Dec 2026, the user: no glareshield's sides over
// the view, the flaps, the gear and the EFIS knobs left of the displays,
// more width for the stick, the PFD and the ND the same size and as low as
// they go, the view first). components/flightgame/padLandscape.ts.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { modeAngles, rangeAngles } from "../flightgame/nd/efisLayout";
import { PAD_LAND, padLandscape, type Box, type Insets } from "../flightgame/padLandscape";

// The game's EFIS knobs and the levers' art (their frames' aspect, the
// caption under each), as FlightGameScreen.tsx gives them.
const knobs = { modeLabels: ["LS", "NAV", "ARC"], modeAngles: modeAngles(3), rangeLabels: ["2.5", "5", "10", "20", "40"], rangeAngles: rangeAngles(5) };
const art = (x0: number, y0: number, x1: number, y1: number) => (w: number) => (w * (y1 - y0)) / (x1 - x0) + 20;
const levers = { speedbrake: art(12, 14, 208, 446), flaps: art(20, 8, 230, 340), gear: art(8, 14, 242, 418) };
const BAR = 48;
const TILT = 36;

const IPADS: { name: string; width: number; height: number; insets: Insets }[] = [
  { name: "iPad Air 11", width: 1180, height: 820, insets: { top: 0, bottom: 20, left: 0, right: 0 } },
  { name: "iPad mini", width: 1133, height: 744, insets: { top: 0, bottom: 20, left: 0, right: 0 } },
  { name: "iPad Pro 13", width: 1376, height: 1032, insets: { top: 0, bottom: 20, left: 0, right: 0 } },
  { name: "iPad 9th generation", width: 1080, height: 810, insets: { top: 0, bottom: 0, left: 0, right: 0 } },
  { name: "the web's preview", width: 1180, height: 820, insets: { top: 0, bottom: 0, left: 0, right: 0 } },
];

const layout = (p: (typeof IPADS)[number], isis = false) =>
  padLandscape({ width: p.width, height: p.height, insets: p.insets, barH: BAR, crown: 106, tiltH: TILT, knobs, levers, isis });

const right = (b: Box) => b.x + b.w;
const foot = (b: Box) => b.y + b.h;
const overlap = (a: Box, b: Box) => a.x < right(b) && b.x < right(a) && a.y < foot(b) && b.y < foot(a);

describe("an iPad's landscape", () => {
  for (const p of IPADS) {
    for (const isis of [false, true]) {
      it(`${p.name}${isis ? ", the standby instrument" : ""}: the displays the same squares at the foot`, () => {
        const l = layout(p, isis);
        assert.ok(l.side >= 230, `${l.side}`);
        assert.equal(l.y0 + l.side, p.height - PAD_LAND.pad, "the displays at the screen's foot");
        assert.equal(l.left.plate.w, l.x0 - PAD_LAND.gap, "the left console up to the PFD");
        assert.equal(l.right.plate.x, l.x0 + 2 * l.side + PAD_LAND.gap, "the right console from the ND");
      });

      it(`${p.name}${isis ? ", the standby instrument" : ""}: the view first, the coaming over the displays only`, () => {
        const l = layout(p, isis);
        assert.ok(l.coaming.y - BAR - p.insets.top >= PAD_LAND.view * p.height - 1, `${l.coaming.y}`);
        assert.equal(l.coaming.x, right(l.left.plate), "from the left console");
        assert.equal(right(l.coaming), l.right.plate.x, "to the right one");
        assert.ok(1220 * l.fcu.s <= 2 * l.side + 1e-9, "the whole FCU on it");
        assert.equal(l.fcu.y + l.fcu.h, Math.round(l.y0 + 0.106 * l.side), "its strip over the PFD's top, above the FMA");
        // Neither console rises over the coaming.
        assert.ok(l.left.plate.y >= l.coaming.y && l.right.plate.y >= l.coaming.y);
      });

      it(`${p.name}${isis ? ", the standby instrument" : ""}: every control in the safe area, none over another`, () => {
        const l = layout(p, isis);
        const parts: [string, Box][] = [
          ["strip", l.left.strip],
          ["thrust", l.left.thrust],
          ["speedbrake", l.left.speedbrake],
          ["flaps", l.left.flaps],
          ["gear", l.left.gear],
          ["efis", l.left.efis],
          ["rudder", l.left.rudder],
          ["tilt", l.right.tilt],
          ["stick", l.right.stick],
          ...(l.right.isis ? [["isis", l.right.isis] as [string, Box]] : []),
          ["displays", { x: l.x0, y: l.y0, w: 2 * l.side, h: l.side }],
        ];
        for (const [name, b] of parts) {
          if (name === "displays") continue;
          assert.ok(b.x >= p.insets.left && right(b) <= p.width - p.insets.right, `${name} across`);
          assert.ok(b.y >= p.insets.top + BAR && foot(b) <= p.height - p.insets.bottom, `${name} down: ${b.y}..${foot(b)}`);
        }
        for (let i = 0; i < parts.length; i++) {
          for (let j = i + 1; j < parts.length; j++) {
            assert.ok(!overlap(parts[i][1], parts[j][1]), `${parts[i][0]} over ${parts[j][0]}`);
          }
        }
        // The left console's parts left of the displays, the right's right of them.
        for (const b of [l.left.strip, l.left.efis, l.left.rudder]) assert.ok(right(b) <= l.x0 - PAD_LAND.gap);
        assert.ok(l.right.stick.x >= l.x0 + 2 * l.side + PAD_LAND.gap);
      });

      it(`${p.name}${isis ? ", the standby instrument" : ""}: the controls at a size to use`, () => {
        const l = layout(p, isis);
        assert.ok(l.right.stick.w >= PAD_LAND.stick.min, `stick ${l.right.stick.w}`);
        assert.ok(l.right.stick.h >= (isis ? 150 : 200), `stick ${l.right.stick.h} high`);
        assert.ok(l.left.thrust.h >= 210, `thrust ${l.left.thrust.h}`);
        assert.ok(l.left.efis.d >= 30, `EFIS knobs ${l.left.efis.d}`);
        assert.ok(l.left.flaps.h >= 100 && l.left.gear.h >= 100, `flaps ${l.left.flaps.h}, gear ${l.left.gear.h}`);
        assert.ok(l.left.rudder.w >= 300, `rudder ${l.left.rudder.w}`);
        if (isis) assert.ok(l.right.isis && l.right.isis.w >= 120, `isis ${l.right.isis?.w}`);
        else assert.equal(l.right.isis, null);
      });
    }
  }

  it("on an 11-inch iPad: more for the view and the stick than sketch 1's layout gave (302 pt displays, the stick's 200)", () => {
    const l = layout(IPADS[0]);
    assert.ok(l.side >= 275, `${l.side}`);
    assert.ok(l.right.stick.w > 200);
    assert.ok(l.coaming.y - BAR >= 0.44 * 820, "nearly half the height in view over the FCU");
    // The ND's map is drawn at the PFD's scale (820 design units high,
    // 1000 across) under the strip over its top: no longer 0.24 of its side.
    const ndTop = l.fcu.y + l.fcu.h - l.y0 + 3;
    assert.ok(Math.min(l.side / 1000, (l.side - ndTop) / 820) === l.side / 1000);
  });
});
