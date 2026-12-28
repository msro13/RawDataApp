// The app's own colour (INK.sky, the sunset's light) stays readable and
// apart from the verdicts: the rule over INK in theme.ts.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, it } from "node:test";

import { faceOf } from "@/components/flashcards/face";
import { CARD_FACES, LIGHT, LOOKS } from "@/components/flightgame/theme";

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

// A colour as it shows over what is under it.
const shown = (colour: string, under: Rgb): Rgb => {
  if (colour.startsWith("#")) return rgb(colour);
  const { c, a } = rgba(colour);
  return over(under, c, a);
};

for (const [name, { INK, HOME, VERDICT_TINT }] of Object.entries(LOOKS)) {
  describe(`the ${name} look`, () => {
    it("has words that read on the page, a card and an inset", () => {
      for (const under of [INK.bg, INK.card, INK.raised]) {
        for (const c of [INK.text, INK.text2]) assert.ok(ratio(shown(c, rgb(under)), rgb(under)) >= 4.5, `${c} on ${under}`);
      }
      for (const [on, words] of [[INK.button, INK.onButton], [INK.button, INK.onButton2], [HOME.accent, HOME.onAccent]]) {
        assert.ok(ratio(shown(words, rgb(on)), rgb(on)) >= 4.5, `${words} on ${on}`);
      }
    });

    it("has verdicts that read as words on the page and a card", () => {
      for (const under of [INK.bg, INK.card]) {
        for (const c of [INK.strong, INK.good, INK.fair, INK.weak, HOME.gold, HOME.silver, HOME.bronze, ...Object.values(VERDICT_TINT)]) {
          assert.ok(ratio(rgb(c), rgb(under)) >= 4.5, `${c} on ${under}`);
        }
      }
    });

    it("has the app's own colour readable on the page, a card and an inset, and its twin on a button", () => {
      for (const under of [INK.bg, INK.card, INK.raised]) {
        assert.ok(ratio(rgb(INK.sky), rgb(under)) >= 4.5, `sky on ${under}`);
        assert.ok(ratio(rgb(INK.sunlit), rgb(under)) >= 4.5, `sunlit on ${under}`);
      }
      assert.ok(ratio(rgb(INK.skyOnButton), rgb(INK.button)) >= 4.5);
      assert.ok(ratio(rgb(INK.sky), rgb(HOME.fieldEdge)) >= 3, "a slider's filled part on its track");
    });

    it("leaves the grey text readable where the sunset is strongest", () => {
      const light = rgba(LIGHT.sunset);
      for (const under of [INK.card, INK.bg]) {
        const lit = over(rgb(under), light.c, light.a);
        assert.ok(ratio(shown(INK.text2, lit), lit) >= 4.5, `text2 in the light on ${under}`);
        assert.ok(ratio(rgb(INK.sunlit), lit) >= 4.5, `sunlit in the light on ${under}`);
      }
    });

    it("never gives a verdict the app's own colour", () => {
      const verdicts: string[] = [INK.strong, INK.good, INK.fair, INK.weak, HOME.bronze];
      for (const own of [INK.sky, INK.skyOnButton, INK.sunlit]) assert.ok(!verdicts.includes(own));
    });
  });
}

// theme.ts's INK and HOME are the dark look. A screen that follows the device
// takes its colours from useLook() or lookStyles (components/ui/scheme.tsx);
// from the import it may take only the sizes, which both looks share.
describe("the screens' colours", () => {
  const ALWAYS_DARK = [
    "components/community/Match.tsx", // the picture shared of a landing
    "components/efato/CrewStrip.tsx",
    "components/flashcards/DebriefDeck.tsx", // a drill's debrief, over the cockpit
    "components/flightgame/cockpit/",
    "components/flightgame/FlightGameScreen.tsx",
    "components/flightgame/GameError.tsx",
    "components/flightgame/replay/",
    "components/flightgame/theme.ts",
    "components/memoryflow/", // the memory items over the 3D cockpit
    "components/session/",
    "components/splash/",
    "components/tester/Onboarding.tsx", // over the night approach's picture
  ];
  const SIZES = ["cardRadius", "insetRadius", "sheetRadius", "pillHeight", "pillHeightSmall", "fieldHeight", "margin"];
  const root = join(__dirname, "../..");
  const files = ["app", "components"]
    .flatMap((dir) => readdirSync(join(root, dir), { recursive: true, encoding: "utf8" }).map((f) => `${dir}/${f.split(sep).join("/")}`))
    .filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__") && !ALWAYS_DARK.some((d) => f.startsWith(d)));

  it("come from the device's look, never from the dark one imported", () => {
    assert.ok(files.length > 100);
    const wrong = files.flatMap((f) => {
      const code = readFileSync(join(root, f), "utf8").replace(/\/\/.*$/gm, "");
      const names = /import \{([^}]*)\} from "[^"]*flightgame\/theme"/.exec(code)?.[1].split(",").map((n) => n.trim()) ?? [];
      return ["INK", "HOME"].filter((n) => names.includes(n)).flatMap((n) => {
        // A file that also takes the look's own of that name is not told apart here.
        const shadowed = new RegExp(`\\{[^}]*\\b${n}\\b[^}]*\\} = useLook\\(\\)|lookStyles\\(\\(\\{[^}]*\\b${n}\\b`).test(code);
        const used = [...code.matchAll(new RegExp(`\\b${n}\\.(\\w+)`, "g"))].map((m) => m[1]);
        return shadowed ? [] : used.filter((k) => !SIZES.includes(k)).map((k) => `${f}: ${n}.${k}`);
      });
    });
    assert.deepEqual(wrong, []);
  });
});

describe("the memory items' cards", () => {
  it("are black and white by turns, the first one black", () => {
    assert.deepEqual([0, 1, 2, 3].map((i) => faceOf(i)), [CARD_FACES.dark, CARD_FACES.light, CARD_FACES.dark, CARD_FACES.light]);
    assert.equal(CARD_FACES.light.card, "#FFFFFF");
    assert.equal(CARD_FACES.light.text, "#000000");
  });

  it("read on either face", () => {
    for (const [name, f] of Object.entries(CARD_FACES)) {
      const card = rgb(f.card);
      const words = (c: string) => {
        if (c.startsWith("#")) return rgb(c);
        const { c: grey, a } = rgba(c);
        return over(card, grey, a);
      };
      for (const c of [f.text, f.text2, f.text3, f.sky]) assert.ok(ratio(words(c), card) >= 4.5, `${c} on the ${name} card`);
      assert.ok(ratio(rgb(f.text), rgb(f.field)) >= 7, `an inset's words on the ${name} card`);
      assert.ok(ratio(shown(f.text2, rgb(f.field)), rgb(f.field)) >= 4.5, `an inset's grey words on the ${name} card`);
      for (const c of [f.caution, ...Object.values(f.verdict)]) {
        assert.ok(ratio(rgb(c), card) >= 3, `${c} on the ${name} card`);
        assert.ok(ratio(rgb(c), rgb(f.field)) >= 3, `${c} on the ${name} card's inset`);
      }
    }
  });
});
