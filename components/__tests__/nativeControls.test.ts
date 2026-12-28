// Every control is the system's own on an iPhone and an iPad (21 Dec 2026,
// the user: "All toggles, pickers, buttons (all components) should be
// native"): SwiftUI's through Expo UI, in the shared pieces' iOS twins
// (components/ui/Buttons, Toggle, Slider; components/tester/Segmented,
// Choice). A hand-made pressable is left only where the system has no such
// control, listed here with why.
// Run with: npm run test:app
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, it } from "node:test";

const ROOT = join(__dirname, "..", "..");
const read = (file: string) => readFileSync(join(ROOT, file), "utf8");

function screens(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const file = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : screens(file);
    return e.name.endsWith(".tsx") ? [relative(".", file).split(sep).join("/")] : [];
  });
}

// What an iPhone runs: not a file whose iOS twin stands in for it, nor
// another platform's.
const ON_IOS = [...screens("app"), ...screens("components")].filter(
  (f) => !/\.(web|android)\.tsx$/.test(f) && (f.endsWith(".ios.tsx") || !existsSync(join(ROOT, f.replace(/\.tsx$/, ".ios.tsx"))))
);

const HAND_MADE = /<(Pressable|HoverPressable|InkButton|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback)\b/;

// A whole card, row or answer, which opens or marks itself.
const CONTENT = [
  "app/interview/index.tsx",
  "app/systemsquiz.tsx",
  "components/flashcards/MemoryCardFaces.tsx",
  "components/home/ChallengeCard.tsx",
  "components/home/ProgressLine.tsx",
  "components/interview/Composer.tsx", // a problem's own words, tapped away
  "components/tasksharing/PhaseListScreen.ios.tsx",
  "components/tasksharing/PracticeScreen.ios.tsx",
  "components/tasksharing/QuizScreen.ios.tsx",
  "components/tester/Cards.tsx",
];
// Where the pilot is in a deck, and the skies of Setup's time of day.
const PICTURES = [
  "app/flashcards.tsx",
  "components/flashcards/DebriefDeck.tsx",
  "components/flightgame/PageDots.tsx",
  "components/flightgame/setup/SetupSheet.tsx",
];
// The aircraft's own controls, drawn as the aircraft has them.
const COCKPIT = [
  "components/flightgame/Ecam.tsx",
  "components/flightgame/FlightGameScreen.tsx", // the FCU band's grip
  "components/flightgame/controls/BrakePanel.tsx",
  "components/flightgame/controls/Sidestick.tsx",
  "components/flightgame/controls/TiltPanel.tsx",
  "components/flightgame/fcu/FcuZoom.tsx",
  "components/flightgame/fcu/GlareshieldFcu.tsx",
  "components/flightgame/nd/EfisPanel.tsx",
];
const OTHER = [
  "components/home/DetentSheet.tsx", // the sheet's handle
  "components/ios/Glass.tsx", // what the cards above are made of
  "components/session/SessionScreen.tsx", // the simulator session's own page, not in the app's menus
  "components/splash/AnimatedSplash.tsx", // a tap anywhere skips it
  "components/tabs/FloatingTabs.tsx", // the iPad's tab bar (9 Dec 2026, the user)
];
const ALLOWED = new Set([...CONTENT, ...PICTURES, ...COCKPIT, ...OTHER]);

describe("the controls are the system's own on an iPhone", () => {
  it("no hand-made button outside the list", () => {
    const found = ON_IOS.filter((f) => HAND_MADE.test(read(f)) && !ALLOWED.has(f));
    assert.deepEqual(found, [], "use PillButton, RoundButton, TextLink or Chip (components/ui/Ink)");
  });

  it("the list names only files that still need it", () => {
    assert.deepEqual([...ALLOWED].filter((f) => !ON_IOS.includes(f) || !HAND_MADE.test(read(f))), []);
  });

  it("no switch but Toggle's", () => {
    const found = ON_IOS.filter((f) => /import \{[^}]*\bSwitch\b[^}]*\} from "react-native"/.test(read(f)));
    assert.deepEqual(found, [], "use components/ui/Toggle");
  });

  for (const file of ["components/ui/Buttons", "components/ui/Toggle", "components/ui/Slider", "components/tester/Segmented", "components/tester/Choice", "components/interview/MoreMenu"]) {
    it(`${file} is SwiftUI on iOS, with the same exports`, () => {
      const names = (f: string) => [...read(f).matchAll(/^export (?:default )?function (\w+)/gm)].map((m) => m[1]).sort();
      assert.ok(existsSync(join(ROOT, `${file}.ios.tsx`)), "has an iOS twin");
      const twin = read(`${file}.ios.tsx`);
      assert.match(twin, /from "(@expo\/ui\/swift-ui|@\/components\/ios\/NativeButton)"/);
      assert.deepEqual(names(`${file}.ios.tsx`), names(`${file}.tsx`));
    });
  }
});
