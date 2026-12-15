// On launch, the marks on the bank scale slide out to the sides, the
// pointer shrinks and the flight-path marker banks into the distance.
// They spring back in sequence, with a glow and a tap on each landing.
// scripts/icon/splash.mjs renders them from the same vectors as the icon.
//
// Every function is a worklet (Reanimated calls them on the UI thread) and
// pure, so the tests can play it in Node. Times in ms from the start, the
// pieces' movements in the icon's widths.

export const SPLASH_MS = 2000;

// The native splash's icon: app.json's expo-splash-screen `imageWidth`
// (points, centred on the screen), with iOS's corner (scripts/icon/splash.mjs);
// half its first size since 8 Dec 2026 (the user: "Make animation smaller.
// half of the size").
export const SPLASH_SIZE = 144;
export const SPLASH_CORNER = 0.224;

// The exact picture fades into the layers over the first moments, as they
// start to move (they match it at rest, closely but not exactly).
export const STILL_MS = 140;
// The pieces are away and the bird banked at OUT_MS.
export const OUT_MS = 280;
// The bird's roll-out to wings level, over its way back.
export const ROLL_MS = [560, 1180] as const;
export const BANK_DEG = 24;

// Each piece comes back over its window, springing past its place.
export const PIECE_MS = {
  marks: [380, 980],
  pointer: [500, 1060],
  bird: [660, 1320],
} as const;
export type Piece = keyof typeof PIECE_MS;

export const GLINT_MS = [1160, 1600] as const;
export const FADE_MS = [1600, SPLASH_MS] as const;
// A tap ends it this fast.
export const SKIP_MS = 220;

// How far each piece is when away.
export const AWAY = {
  marks: 0.44, // sideways, right off the icon's edge, shadow and all
  pointerScale: 0.15,
  bird: 0.3, // up
  birdScale: 0.45, // smaller by
};

export function clamp01(x: number): number {
  "worklet";
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

// From 0 at a to 1 at b.
export function phase(t: number, a: number, b: number): number {
  "worklet";
  return clamp01((t - a) / (b - a));
}

export function easeInOut(u: number): number {
  "worklet";
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOut(u: number): number {
  "worklet";
  return 1 - Math.pow(1 - u, 3);
}

export function easeIn(u: number): number {
  "worklet";
  return u * u * u;
}

// A spring's way from 0 to 1, overshooting about 10% and back, ending at
// exactly 1 with u = 1 (so every piece is home when its window ends).
const SPRING_DECAY = 4;
const SPRING_TURNS = 1.1;
export function settle(u: number): number {
  "worklet";
  const v = clamp01(u);
  return 1 - (1 - v) * Math.exp(-SPRING_DECAY * v) * Math.cos(2 * Math.PI * SPRING_TURNS * v);
}
// Where in its window a spring first reaches 1 (the cosine's first zero):
// the moment a piece lands in its place.
export const ARRIVE_U = 1 / (4 * SPRING_TURNS);

// How far away a piece is: 0 at rest (negative past it, as it springs in),
// 1 when away. It leaves with the others and comes back in its own window.
export function away(t: number, piece: Piece): number {
  "worklet";
  const [a, b] = PIECE_MS[piece];
  if (t < a) return easeInOut(phase(t, 0, OUT_MS));
  return 1 - settle(phase(t, a, b));
}

// The moment a piece lands in its place (ms).
export function arrival(piece: Piece): number {
  const [a, b] = PIECE_MS[piece];
  return a + ARRIVE_U * (b - a);
}

// The bird's bank (degrees, its wings turned clockwise, right wing down):
// it banks as it goes, holds it away and rolls out on its way back.
export function bank(t: number): number {
  "worklet";
  if (t < OUT_MS) return BANK_DEG * easeInOut(phase(t, 0, OUT_MS));
  return BANK_DEG * (1 - settle(phase(t, ROLL_MS[0], ROLL_MS[1])));
}

// The moment the bird's wings come level (the roll-out's first pass
// through 0).
export const LEVEL_MS = ROLL_MS[0] + ARRIVE_U * (ROLL_MS[1] - ROLL_MS[0]);

// A light's flash as something lands at `at` (ms): up quickly, down slowly,
// leaving it lit a little (`rest`) until the splash fades.
export function flash(t: number, at: number, rest: number): number {
  "worklet";
  if (t < at - 160) return 0;
  const d = (t - at) / (t < at ? 110 : 260);
  return clamp01(Math.exp(-d * d) + rest * phase(t, at, at + 300));
}

// The glows' light, piece by piece (0 to 1).
export function glow(t: number, piece: Piece): number {
  "worklet";
  const [a, b] = PIECE_MS[piece];
  return flash(t, a + ARRIVE_U * (b - a), 0.35);
}

// The glint: where its middle is across the icon (from left of it to past
// its right edge) and how bright.
export function glintX(t: number): number {
  "worklet";
  return -0.5 + 2 * easeInOut(phase(t, GLINT_MS[0], GLINT_MS[1]));
}

export function glintOpacity(t: number): number {
  "worklet";
  const u = phase(t, GLINT_MS[0], GLINT_MS[1]);
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
}

// The halo on the backdrop: it blooms as the icon comes alive and breathes
// with the pieces landing.
export function haloOpacity(t: number): number {
  "worklet";
  return easeOut(phase(t, 0, 700)) * (0.85 + 0.15 * Math.sin(Math.PI * phase(t, 600, 1500)));
}

export function haloScale(t: number): number {
  "worklet";
  return 0.82 + 0.18 * easeOut(phase(t, 0, 900));
}

// The picture's own still over the layers, at the start.
export function stillOpacity(t: number): number {
  "worklet";
  return 1 - phase(t, 0, STILL_MS);
}

// The whole splash: there, then fading into the app, the icon lifting a
// little as it goes.
export function splashOpacity(t: number): number {
  "worklet";
  return 1 - easeIn(phase(t, FADE_MS[0], FADE_MS[1]));
}

export function iconScale(t: number): number {
  "worklet";
  return 1 + 0.05 * easeIn(phase(t, FADE_MS[0], FADE_MS[1]));
}

// The phone's taps as the pieces land: light for the bank marks, medium for the
// pointer, heavy for the bird, and the selection tick as the bird's wings
// come level.
export type Tap = "light" | "medium" | "heavy" | "tick";
export function taps(): { at: number; tap: Tap }[] {
  return [
    { at: LEVEL_MS, tap: "tick" as const },
    { at: arrival("marks"), tap: "light" as const },
    { at: arrival("pointer"), tap: "medium" as const },
    { at: arrival("bird"), tap: "heavy" as const },
  ].sort((a, b) => a.at - b.at);
}
