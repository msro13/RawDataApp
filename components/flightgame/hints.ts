// The game's first-time hints, remembered on the device (one small text,
// components/storage/textStore): that a swipe across the display turns
// between the PFD and the ND (decided 11 Nov 2026, the user: a temporary
// notice the first time, so the swipe is learned). The hint shows on the
// first approaches until the page has been turned once, three times at
// most; never in the Challenge, which is flown on the PFD alone. And the
// Challenge's "How to land" card before its first countdown (28 Nov 2026,
// the user: the Challenge first), until its Start is pressed once.
import { readText, writeText } from "@/components/storage/textStore";

const NAME = "game-hints.json";
const MAX_SHOWN = 3;

type Hints = { v: 1; swipeShown: number; swiped: boolean; howToLand?: boolean };
const NONE: Hints = { v: 1, swipeShown: 0, swiped: false };

let cache: Hints | undefined;

function load(): Hints {
  if (cache) return cache;
  try {
    const o = JSON.parse(readText(NAME) ?? "null");
    cache =
      o && o.v === 1
        ? {
            v: 1,
            swipeShown: Number.isFinite(o.swipeShown) ? Math.max(0, Math.floor(o.swipeShown)) : 0,
            swiped: o.swiped === true,
            howToLand: o.howToLand === true,
          }
        : NONE;
  } catch {
    cache = NONE;
  }
  return cache;
}

function save(h: Hints) {
  cache = h;
  writeText(NAME, JSON.stringify(h));
}

// Whether the swipe hint still has to show.
export const swipeHintDue = () => !load().swiped && load().swipeShown < MAX_SHOWN;

export function noteSwipeHintShown(): void {
  const h = load();
  save({ ...h, swipeShown: h.swipeShown + 1 });
}

// The page was turned; true the first time ever.
export function noteSwiped(): boolean {
  const h = load();
  if (h.swiped) return false;
  save({ ...h, swiped: true });
  return true;
}

// Whether the Challenge's "How to land" card still has to show.
export const howToLandDue = () => load().howToLand !== true;

export function noteHowToLandSeen(): void {
  const h = load();
  if (!h.howToLand) save({ ...h, howToLand: true });
}
