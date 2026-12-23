// Home's sheet (DetentSheet.tsx): the heights it rests at and where a drag
// leaves it. Pure (no React Native), so the tests can run it; the snapping
// and the rubber band are worklets, as the sheet's gesture calls them on
// the UI thread.
import { SPACING } from "@/components/flightgame/theme";

// The heights it rests at, highest first: full, middle and low (7 Dec 2026,
// the user: a middle height, where Home opens, low enough for the runway
// behind to show; full and low since 18 Nov 2026, full, half and low before).
export type Detent = "full" | "middle" | "low";
export const DETENTS: readonly Detent[] = ["full", "middle", "low"];
export const NAMES: Record<Detent, string> = { full: "Full", middle: "Middle", low: "Low" };
// Where Home opens (7 Dec 2026, the user: "When the user opens the app, the
// main menu should be lower so that the runway in the background can be
// seen").
export const OPENS: Detent = "middle";
// The middle height's top, of the page's height: where the user left the
// sheet on the screenshot they chose it from, 285 pt down an iPhone 13's
// 844. The aircraft shows above it on every phone; kept to the middle half of the way from full to low, so the three
// stay apart on a short page (a phone turned).
const MIDDLE_AT = 0.338;
const LOW_SHOWS = 218; // pt of the sheet left showing over the tab bar, low (the greeting, the rank and the Challenge's line)
const FLING_S = 0.3; // how far ahead a fling's speed carries the choice of height
const COMMIT = 0.25; // of the way to the next height, a drag that goes there
const FLUNG_BACK = 300; // pt/s back towards where it began: a drag that does not

// The sheet's top at each height, pt from the page's top; and at full (the
// sheet's own top, which the others are offsets from), whether or not full
// is one of them.
export function detentTops(
  pageH: number,
  topInset: number,
  bottomInset: number,
  detents: readonly Detent[] = DETENTS
): { tops: number[]; full: number } {
  const full = topInset + SPACING.sm;
  const low = Math.max(full, pageH - LOW_SHOWS - bottomInset);
  const quarter = (low - full) / 4;
  const middle = Math.round(Math.min(low - quarter, Math.max(full + quarter, pageH * MIDDLE_AT)));
  const at: Record<Detent, number> = { full, middle, low };
  return { tops: detents.map((d) => at[d]), full };
}

// The height a drag ends at: the nearest to where its speed carries it,
// but at most one height past where it was let go (a flick down from full
// stops in the middle, where the aircraft shows); and a drag a quarter of the
// way to the next height goes there, unless flung back (with heights far
// apart, half the way is a long drag).
export function snapIndex(tops: readonly number[], from: number, y: number, velocityY: number): number {
  "worklet";
  const nearest = (to: number) => {
    "worklet";
    let best = 0;
    for (let i = 1; i < tops.length; i++) {
      if (Math.abs(tops[i] - to) < Math.abs(tops[best] - to)) best = i;
    }
    return best;
  };
  const here = nearest(y);
  const best = Math.max(here - 1, Math.min(here + 1, nearest(y + velocityY * FLING_S)));
  const start = nearest(from);
  if (best !== start) return best;
  const dir = y > tops[start] ? 1 : -1;
  const next = start + dir;
  if (next < 0 || next >= tops.length) return best;
  const gone = Math.abs(y - tops[start]) / Math.abs(tops[next] - tops[start]);
  return gone >= COMMIT && velocityY * dir > -FLUNG_BACK ? next : best;
}

// Past the full or the low height the sheet follows a drag less and less.
export function rubberBand(y: number, top: number, bottom: number): number {
  "worklet";
  if (y < top) return top - Math.sqrt(top - y) * 4;
  if (y > bottom) return bottom + Math.sqrt(y - bottom) * 4;
  return y;
}

// The height a turn of the web's wheel goes to: down raises the sheet, up
// lowers it; at full only a turn begun at the content's top (`fromTop`)
// does, the rest being the content's scroll.
export function wheelStep(index: number, count: number, deltaY: number, fromTop: boolean): number {
  if (Math.abs(deltaY) < 4) return index;
  if (deltaY > 0) return Math.max(0, index - 1);
  if (index === 0 && !fromTop) return index;
  return Math.min(count - 1, index + 1);
}
