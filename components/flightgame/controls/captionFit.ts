// A lever caption's size (Caption.tsx), pure so it can be tested.

// The bold B612 Mono's advance, of the font size; the caption's largest
// size, its smallest, its padding and its letter spacing at the largest.
export const ADVANCE = 0.65;
const MAX_PT = 11;
export const MIN_PT = 7;
const PAD = 6;
const SPACING = 0.4;

// The caption's size and padding for a lever `width` wide: its own 11 pt
// where it fits, smaller where the lever is narrow (7 Dec 2026, the user:
// in landscape "GEAR UP" and "FLAPS 0" showed as "GEAR…" and "FLAP…").
export function captionFit(text: string, width?: number): { fontSize: number; pad: number; spacing: number } {
  const n = Math.max(1, text.length);
  if (width === undefined) return { fontSize: MAX_PT, pad: PAD, spacing: SPACING };
  const full = n * (ADVANCE * MAX_PT + SPACING) + 2 * PAD;
  if (full <= width) return { fontSize: MAX_PT, pad: PAD, spacing: SPACING };
  const pad = 3;
  return { fontSize: Math.max(MIN_PT, Math.min(MAX_PT, Math.floor(((width - 2 * pad) / (n * ADVANCE)) * 2) / 2)), pad, spacing: 0 };
}
