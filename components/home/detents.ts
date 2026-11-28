// Home's sheet (DetentSheet.tsx): the heights it rests at and where a drag
// leaves it. Pure (no React Native), so the tests can run it; the snapping
// and the rubber band are worklets, as the sheet's gesture calls them on
// the UI thread.
import { SPACING } from "@/components/flightgame/theme";

// The heights it rests at, highest first: full and low (18 Nov 2026, the
// user: two, not three; full, half and low before).
export type Detent = "full" | "half" | "low";
export const DETENTS: readonly Detent[] = ["full", "low"];
export const NAMES: Record<Detent, string> = { full: "Full", half: "Half", low: "Low" };
const HALF_AT = 0.44; // of the page's height, the sheet's top
const LOW_SHOWS = 250; // pt of the sheet left showing over the tab bar, low (its title, the greeting and the next approach)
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
  const half = Math.min(low, Math.max(full, Math.round(pageH * HALF_AT)));
  const at: Record<Detent, number> = { full, half, low };
  return { tops: detents.map((d) => at[d]), full };
}

// The height a drag ends at: the nearest to where its speed carries it;
// but a drag a quarter of the way to the next height goes there, unless
// flung back (with two heights far apart, half the way is a long drag).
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
  const best = nearest(y + velocityY * FLING_S);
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
