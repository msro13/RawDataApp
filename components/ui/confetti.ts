// The confetti's pieces for a new best (13 Dec 2026, the plan's "Fun and
// progression" row): made once, from a seed, so the same pieces fall each
// time and nothing is made while they fall. Pure; drawn by Confetti.tsx.
// Colours: the Challenge's own light and the app's sky, and white
// (theme.ts's rule: colour that says something; here, a new best).
import { INK } from "@/components/flightgame/theme";

export type Piece = {
  x: number; // 0..1 across
  delay: number; // s
  fall: number; // 0..1 of the height it falls
  sway: number; // px either side
  turns: number; // whole turns as it falls
  w: number;
  h: number;
  color: string;
};

const COLORS = [INK.sunlit, INK.sky, INK.text, INK.sunlit];

// A small, fixed random stream (mulberry32).
function stream(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function confettiPieces(n: number, seed = 1307): Piece[] {
  const r = stream(seed);
  return Array.from({ length: n }, (_, k) => ({
    x: r(),
    delay: r() * 0.5,
    fall: 0.55 + r() * 0.45,
    sway: 8 + r() * 22,
    turns: 1 + Math.floor(r() * 3),
    w: 6 + r() * 5,
    h: 10 + r() * 8,
    color: COLORS[k % COLORS.length],
  }));
}
