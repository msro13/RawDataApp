// A phone's landscape layout (components/flightgame/phoneLandscape.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import { BAND, bandHeight, BUTTONS, END_PB, GS_H, inPart, LCD, partWidth, WINDOWS } from "@/components/flightgame/fcu/glareshield";
import { phoneLandscape, PHONE_LAND } from "@/components/flightgame/phoneLandscape";

const CROWN = 106; // PFD_SILL.crown
const BAR_H = 40;

// iPhone 15 Pro, iPhone SE, iPhone 16 Pro Max, an Android phone.
const PHONES = [
  { name: "iPhone 15 Pro", width: 852, height: 393, insets: { top: 0, bottom: 21, left: 59, right: 59 } },
  { name: "iPhone SE", width: 667, height: 375, insets: { top: 0, bottom: 0, left: 0, right: 0 } },
  { name: "iPhone 16 Pro Max", width: 956, height: 440, insets: { top: 0, bottom: 21, left: 62, right: 62 } },
  { name: "Pixel 8", width: 915, height: 412, insets: { top: 0, bottom: 0, left: 24, right: 0 } },
];

const layout = (p: (typeof PHONES)[number], isis = false) => phoneLandscape({ ...p, barH: BAR_H, crown: CROWN, isis });

test("the PFD and the ND are at least twice the size of sketch 1's (about 106 pt on an iPhone 15 Pro)", () => {
  const l = layout(PHONES[0]);
  assert.ok(l.side >= 190, `side ${l.side}`);
  assert.ok(l.shownH >= 0.95 * l.side, `shown ${l.shownH}`);
});

for (const p of PHONES) {
  for (const isis of [false, true]) {
    test(`${p.name}${isis ? ", the standby instrument" : ""}: everything inside the safe area, nothing overlapping`, () => {
      const l = layout(p, isis);
      const safeL = p.insets.left;
      const safeR = p.width - p.insets.right;
      const bottom = p.height - p.insets.bottom;
      const rowR = l.x0 + 2 * l.side;
      // The displays and the strip under them, down to the safe area's foot.
      assert.equal(l.y0 + l.shownH + l.stripH, bottom);
      assert.ok(l.shownH >= PHONE_LAND.shownMin * l.side - 1);
      assert.ok(l.shownH <= l.side);
      // The windshield keeps its share in view under the bar.
      assert.ok(l.ct - l.bandH >= p.insets.top + BAR_H + Math.round(p.height * PHONE_LAND.view) - 1);
      // The columns either side of the displays, in the safe area.
      const leftR = l.left.x + l.left.thrW + PHONE_LAND.pad + l.left.leverW;
      assert.ok(l.left.x >= safeL);
      assert.ok(leftR <= l.x0, `left column ${leftR} over the displays ${l.x0}`);
      const rightEnd = rowR + (l.isis ? l.isis.w + PHONE_LAND.pad : 0);
      assert.ok(l.right.x >= rightEnd, `right column ${l.right.x} over the displays ${rightEnd}`);
      assert.ok(l.right.x + l.right.leverW + PHONE_LAND.pad + l.right.stickW <= safeR + 0.5);
      assert.ok(l.right.stickW >= PHONE_LAND.stick.min);
      // The rudder under the thrust quadrant and the speedbrake, at the foot.
      assert.ok(l.rudder.y >= l.ct + PHONE_LAND.pad + l.left.h);
      assert.ok(l.rudder.y + PHONE_LAND.rudderH <= bottom);
      assert.equal(l.rudder.w, leftR - l.left.x);
      // The thrust levers keep a long travel (shorter in the drill, where
      // the standby instrument narrows the displays and the windshield
      // takes the height they leave).
      assert.ok(l.left.h >= (isis ? 110 : 140), `thrust ${l.left.h}`);
      if (isis) assert.ok(l.isis === null || l.isis.w >= PHONE_LAND.isis.min);
      else assert.equal(l.isis, null);
      // The band over the displays, in the safe area.
      assert.ok(l.bandS > 0);
      assert.equal(l.bandH, bandHeight(l.bandS));
      const bandW = partWidth("all") * l.bandS;
      assert.ok(l.x0 + l.side - bandW / 2 >= safeL && l.x0 + l.side + bandW / 2 <= safeR);
    });
  }
}

test("the band holds the windows, their legends and the master lights whole", () => {
  for (const r of [LCD.left, LCD.right, ...Object.values(WINDOWS)]) assert.ok(r.y + r.h <= BAND.units, `window to ${r.y + r.h}`);
  for (const b of ["MASTER_WARN", "MASTER_CAUT"] as const) assert.ok(BUTTONS[b].cy + END_PB.h / 2 <= BAND.units);
  assert.ok(BAND.units < GS_H / 3);
  assert.ok(inPart("all", { ...LCD.left, h: LCD.left.h }));
});
