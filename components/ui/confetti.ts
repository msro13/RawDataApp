// The confetti's pieces (13 Dec 2026, the plan's "Fun and progression"
// row): made once, from a seed, so the same pieces fly each time and
// nothing is made while they fly. Pure; drawn by Celebration.tsx. Two
// ways (15 Dec 2026, the report's celebration by the landing,
// flightgame/landing/celebration.ts): a rain from the card's top, and a
// Butter's burst out from behind the figure, up and falling back.
// Colours: the Challenge's own light and the app's sky, and white (black on a light page)
// (theme.ts's rule: colour that says something; here, a new best).
import { LOOKS } from "@/components/flightgame/theme";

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

export type Scheme = keyof typeof LOOKS;
const coloursOf = (scheme: Scheme) => {
  const { sunlit, sky, text } = LOOKS[scheme].INK;
  return [sunlit, sky, text, sunlit];
};

// A small, fixed random stream (mulberry32).
export function stream(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function confettiPieces(n: number, scheme: Scheme = "dark", seed = 1307): Piece[] {
  const colours = coloursOf(scheme);
  const r = stream(seed);
  return Array.from({ length: n }, (_, k) => ({
    x: r(),
    delay: r() * 0.5,
    fall: 0.55 + r() * 0.45,
    sway: 8 + r() * 22,
    turns: 1 + Math.floor(r() * 3),
    w: 6 + r() * 5,
    h: 10 + r() * 8,
    color: colours[k % colours.length],
  }));
}

// A piece of the burst: launched from (x0, y0), fractions of the card,
// at `angle` from straight up (rad) and `speed` (card heights a second),
// then falling under `GRAVITY`.
export type BurstPiece = Omit<Piece, "x" | "fall"> & { angle: number; speed: number };

export const GRAVITY = 0.9; // card heights a second, a second
export const BURST_S = 2.2; // how long a piece flies

export function burstPieces(n: number, scheme: Scheme = "dark", seed = 1512): BurstPiece[] {
  const colours = coloursOf(scheme);
  const r = stream(seed);
  return Array.from({ length: n }, (_, k) => ({
    angle: (r() * 2 - 1) * 1.05,
    speed: 0.5 + r() * 0.22, // the highest a quarter of the card up
    delay: r() * 0.12,
    sway: 4 + r() * 10,
    turns: 1 + Math.floor(r() * 4),
    w: 5 + r() * 5,
    h: 9 + r() * 8,
    color: colours[k % colours.length],
  }));
}

// Where a burst's piece is `t` seconds after it leaves, in card heights
// from where it left (y down).
export function burstAt(p: BurstPiece, t: number): { x: number; y: number } {
  "worklet";
  return {
    x: Math.sin(p.angle) * p.speed * t * 0.32, // spread across the card, not off it
    y: -Math.cos(p.angle) * p.speed * t + 0.5 * GRAVITY * t * t,
  };
}

// The glints round the report's figure: small sparkles that rise, swell and
// go, each from its own place round the middle (dx, dy: fractions of the
// figure's width and height from its centre).
export type Glint = { dx: number; dy: number; rise: number; delay: number; size: number; color: string };

export function glintPieces(n: number, scheme: Scheme = "dark", seed = 905): Glint[] {
  const { INK } = LOOKS[scheme];
  const r = stream(seed);
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * 2 * Math.PI + r() * 0.5;
    return {
      dx: Math.cos(a) * (0.35 + r() * 0.25),
      dy: Math.sin(a) * (0.3 + r() * 0.25),
      rise: 14 + r() * 26,
      delay: 0.15 + r() * 0.9,
      size: 6 + r() * 6,
      color: k % 3 === 2 ? INK.sky : k % 3 === 1 ? INK.sunlit : INK.text,
    };
  });
}
