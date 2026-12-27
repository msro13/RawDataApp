// A phone's portrait layout (components/flightgame/phonePortrait.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import { partWidth } from "@/components/flightgame/fcu/glareshield";
import { phonePortrait, PORTRAIT } from "@/components/flightgame/phonePortrait";

const BAR_H = 40;
const PHONES = [
  { name: "iPhone 15 Pro", width: 393, height: 852, top: 59, bottom: 34 },
  { name: "iPhone 13 mini", width: 375, height: 812, top: 50, bottom: 34 },
  { name: "iPhone SE", width: 375, height: 667, top: 20, bottom: 0 },
  { name: "iPhone 16 Pro Max", width: 440, height: 956, top: 62, bottom: 34 },
];
const layout = (p: (typeof PHONES)[number], keepBottom = false) => phonePortrait({ ...p, barH: BAR_H, keepBottom });

// The windshield's room before the rudder left the foot of the screen (27
// Dec 2026): the same shares, the rudder's row and the whole inset under
// the pedestal.
const before = (p: (typeof PHONES)[number]) => {
  const H = p.height - p.top - p.bottom - BAR_H;
  const gain = Math.round(H * PORTRAIT.viewGain);
  return p.top + BAR_H + gain + Math.round(Math.round((H - gain) * PORTRAIT.pfd) * PORTRAIT.window);
};

for (const p of PHONES) {
  test(`${p.name}: the parts fill the screen, and nothing is squeezed out`, () => {
    const l = layout(p);
    assert.equal(l.viewH + l.gsH + PORTRAIT.panelGap + l.rowH + l.pedH + l.reserve, p.height);
    assert.equal(l.displayH + l.rudderH, l.rowH);
    assert.equal(l.displayW + 2 * l.sideW, p.width);
    // The levers' captions, the rudder's knob and the display's scales have
    // their room.
    assert.ok(l.pedH >= 95, `pedestal ${l.pedH}`);
    assert.ok(l.rudderH >= 38);
    assert.ok(l.displayH >= 0.98 * l.displayW, `display ${l.displayW} x ${l.displayH}`);
    assert.ok(l.sideW >= PORTRAIT.sideW);
    assert.ok(partWidth("all") * l.gsS <= p.width - 2 * PORTRAIT.gsSide + 0.5);
  });

  test(`${p.name}: the windshield has most of the rudder's former row, and of the inset under it`, () => {
    const l = layout(p);
    const freed = PORTRAIT.rudderRow + p.bottom - l.reserve - PORTRAIT.displayRoom;
    assert.equal(l.viewH - before(p), freed);
    assert.ok(freed >= 44, `${freed} pt`);
  });
}

test("an iPhone 15 Pro sees at least a quarter more outside under the bar's top", () => {
  const p = PHONES[0];
  assert.ok((layout(p).viewH - p.top) / (before(p) - p.top) >= 1.25);
});

test("Android's system buttons keep the whole inset", () => {
  const l = layout({ name: "Pixel 8", width: 412, height: 915, top: 40, bottom: 48 }, true);
  assert.equal(l.reserve, 48);
});
