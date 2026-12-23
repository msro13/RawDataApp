// Home's background (Blooms.tsx): the evening sky's light, out of focus on
// black, moving with the sheet and its content (23 Dec 2026, the user: "a
// black background with color blooms and effects that react to scroll
// movement", in the place of the night approach's photo). Where each bloom
// and each light stands for a given scroll. Pure (no React Native), so the
// tests can run it; what the frames call is a worklet.
//
// One number drives it all, the travel: how far the pilot has moved the
// page, pt, from where Home opens, the sheet's rise and its content's scroll
// added up, so a drag from low to full and on down the cards is one motion.
// Each bloom goes the content's way at its own depth, slower than the cards,
// and comes round again past the page's edge, out of sight. `lag` is how far
// a spring following the travel is behind it, so a quick flick is a large
// one, and it dies away by itself: the blooms trail by it, stretch and
// brighten with it, and the lights draw out into streaks.
import { BLOOM } from "@/components/flightgame/theme";

export type Hue = keyof typeof BLOOM;

export type BloomSpec = {
  hue: Hue;
  x: number; // its centre as Home opens, of the page's width and height
  y: number; // (over 1: under the page, coming up as it scrolls)
  size: number; // its diameter, of the page's mean side
  depth: number; // how fast it goes, of the content's speed
  alpha: number; // at rest
};

// As Home opens the blue stands behind the aircraft and the ember low on the
// right, at the sheet's edge; the rose, the teal and the indigo come up
// under the cards.
export const BLOOMS: readonly BloomSpec[] = [
  { hue: "azure", x: 0.2, y: 0.12, size: 1.3, depth: 0.36, alpha: 0.6 },
  { hue: "ember", x: 0.98, y: 0.36, size: 1.05, depth: 0.44, alpha: 0.5 },
  { hue: "rose", x: 0.08, y: 0.66, size: 1.1, depth: 0.4, alpha: 0.42 },
  { hue: "teal", x: 0.95, y: 0.96, size: 1.15, depth: 0.34, alpha: 0.4 },
  { hue: "indigo", x: 0.25, y: 1.35, size: 1.25, depth: 0.45, alpha: 0.55 },
  { hue: "azure", x: 0.8, y: 1.75, size: 1.2, depth: 0.4, alpha: 0.5 },
];

export type LightSpec = { x: number; y: number; size: number; depth: number; alpha: number; warm: boolean };

// The small lights: spread by the golden ratio, so they look strewn and
// never clump, the nearer the larger, the brighter and the faster.
export const LIGHTS: readonly LightSpec[] = Array.from({ length: 22 }, (_, i) => {
  const near = ((i * 7) % 11) / 10;
  return {
    x: (0.13 + i * 0.6180339887) % 1,
    y: (i + 0.5) / 22,
    size: 1.6 + 1.8 * near,
    depth: 0.55 + 0.6 * near,
    alpha: 0.28 + 0.4 * near,
    warm: i % 3 === 0,
  };
});

// The lag, of the page's height, at which a flick has its whole effect.
const FULL_AT = 0.45;
const TRAIL = 0.35; // of the lag, how far a bloom hangs back
export const STRETCH = 0.45; // a bloom's, in height, at the whole effect
const STREAK = 16; // a light's length at the whole effect, times its size

export type Placed = { x: number; y: number; scaleX: number; scaleY: number; opacity: number };

// 0 still, 1 a hard flick, either way.
export function energyOf(lag: number, pageH: number): number {
  "worklet";
  return Math.min(1, Math.abs(lag) / (FULL_AT * Math.max(1, pageH)));
}

// `y` brought round into [−over, pageH + over).
export function wrap(y: number, pageH: number, over: number): number {
  "worklet";
  const span = pageH + 2 * over;
  return ((((y + over) % span) + span) % span) - over;
}

export function bloomSize(b: { size: number }, pageW: number, pageH: number): number {
  "worklet";
  return b.size * Math.sqrt(pageW * pageH);
}

// A bloom's centre and shape. It turns round only once all of it, at its
// longest, is off the page, so it is never seen to jump.
export function placeBloom(b: BloomSpec, travel: number, lag: number, pageW: number, pageH: number): Placed {
  "worklet";
  const e = energyOf(lag, pageH);
  const over = (bloomSize(b, pageW, pageH) / 2) * (1 + STRETCH);
  const gone = b.depth * travel - TRAIL * lag;
  const sway = Math.sin((gone / Math.max(1, pageH)) * Math.PI) * 0.12;
  return {
    x: (b.x + (b.x > 0.5 ? -sway : sway)) * pageW,
    y: wrap(b.y * pageH - gone, pageH, over),
    scaleX: 1 - 0.1 * e,
    scaleY: 1 + STRETCH * e,
    opacity: b.alpha + (1 - b.alpha) * 0.45 * e,
  };
}

export function placeLight(l: LightSpec, travel: number, lag: number, pageW: number, pageH: number): Placed {
  "worklet";
  const e = energyOf(lag, pageH);
  const long = 1 + STREAK * e * l.depth;
  return {
    x: l.x * pageW,
    y: wrap(l.y * pageH - l.depth * travel, pageH, l.size * (1 + STREAK * 1.2)),
    scaleX: 1,
    scaleY: long,
    opacity: Math.min(1, l.alpha + 0.3 * e),
  };
}

// The travel for the sheet's top at `pos` (−1 before the page is measured)
// and its content scrolled by `scrollY`.
export function travelOf(pos: number, scrollY: number, opensAt: number): number {
  "worklet";
  return pos < 0 ? 0 : opensAt - pos + Math.max(0, scrollY);
}
