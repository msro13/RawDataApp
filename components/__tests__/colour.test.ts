// The app's own colour (INK.sky, the sunset's light) stays readable and
// apart from the verdicts: the rule over INK in theme.ts.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { HOME, INK, LIGHT } from "@/components/flightgame/theme";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const over = (under: Rgb, c: Rgb, a: number) => under.map((u, i) => u * (1 - a) + c[i] * a) as Rgb;
const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// "rgba(r, g, b, a)", the first in a string.
const rgba = (s: string): { c: Rgb; a: number } => {
  const n = /rgba\(([^)]+)\)/.exec(s)![1].split(",").map(Number);
  return { c: n.slice(0, 3) as Rgb, a: n[3] };
};

describe("the app's own colour", () => {
  it("reads on black, a card and an inset, and its dark twin on white", () => {
    for (const under of [INK.bg, INK.card, INK.raised]) {
      assert.ok(ratio(rgb(INK.sky), rgb(under)) >= 4.5, `sky on ${under}`);
      assert.ok(ratio(rgb(INK.sunlit), rgb(under)) >= 4.5, `sunlit on ${under}`);
    }
    assert.ok(ratio(rgb(INK.skyOnWhite), rgb(INK.button)) >= 4.5);
    assert.ok(ratio(rgb(INK.sky), rgb(HOME.fieldEdge)) >= 3, "a slider's filled part on its track");
  });

  it("leaves the grey text readable where the sunset is strongest", () => {
    const light = rgba(LIGHT.sunset);
    const grey = rgba(INK.text2);
    for (const under of [INK.card, INK.bg]) {
      const lit = over(rgb(under), light.c, light.a);
      assert.ok(ratio(over(lit, grey.c, grey.a), lit) >= 4.5, `text2 in the light on ${under}`);
      assert.ok(ratio(rgb(INK.sunlit), lit) >= 4.5, `sunlit in the light on ${under}`);
    }
  });

  it("is never a verdict's colour", () => {
    const verdicts: string[] = [INK.strong, INK.good, INK.fair, INK.weak, HOME.bronze];
    for (const own of [INK.sky, INK.skyOnWhite, INK.sunlit]) assert.ok(!verdicts.includes(own));
  });
});
