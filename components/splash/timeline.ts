// The animated splash's choreography (decided 8 Dec 2026, the user: the
// splash "gets alive and the components that form the icon start", "well
// lit and colorful"; of the options offered, "Assemble + roll-out", about
// 2 s on every launch with a tap to skip, haptics and a colourful halo).
//
// The icon is an attitude sphere in glass (scripts/icon/build.py): the sky
// and the ground with the pitch scale on them and the white horizon bar
// between them, the aircraft symbol (two black wings and the centre
// square, rimmed in gold), the clear glass track index and the green bird.
// From the native splash's still picture the pieces pull away (the wings
// off the sides, the square to a point, the track index up, the bird down)
// as the sphere banks and pitches; the sphere rolls out to wings level with
// a little overshoot, as on final, and the pieces spring back in one after
// another, each lighting up as it locks in place (a tap on the phone for
// each, a firmer one for the bird); a glint sweeps across the glass and the
// splash fades into the app.
//
// Every function is a worklet (Reanimated calls them on the UI thread) and
// pure, so the tests can play it in Node. Times in ms from the start, the
// pieces' movements in the icon's widths.

export const SPLASH_MS = 2000;

// The native splash's icon: app.json's expo-splash-screen `imageWidth`
// (points, centred on the screen), with iOS's corner (scripts/icon/build.py);
// half its first size since 8 Dec 2026 (the user: "Make animation smaller.
// half of the size").
export const SPLASH_SIZE = 144;
export const SPLASH_CORNER = 0.224;

// The exact picture fades into the layers over the first moments, as they
// start to move (they match it at rest, closely but not exactly).
export const STILL_MS = 140;
// The pieces are away and the sphere banked at OUT_MS.
export const OUT_MS = 280;
// The sphere's roll-out: from OUT_MS to ROLL_END_MS.
export const ROLL_END_MS = 1060;
export const BANK_DEG = 15;
export const PITCH = 0.05; // the horizon moves down by this much (nose up)

// Each piece comes back over its window, springing past its place.
export const PIECE_MS = {
  wings: [380, 980],
  square: [500, 1060],
  track: [620, 1140],
  bird: [740, 1320],
} as const;
export type Piece = keyof typeof PIECE_MS;

export const GLINT_MS = [1160, 1600] as const;
export const FADE_MS = [1600, SPLASH_MS] as const;
// A tap ends it this fast.
export const SKIP_MS = 220;

// How far each piece is when away.
export const AWAY = {
  wing: 0.36, // sideways, right off the icon's edge, shadow and all
  squareScale: 0.15,
  track: 0.12, // up
  bird: 0.16, // down
  birdScale: 0.35, // smaller by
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

// The sphere's bank (degrees, the horizon turned clockwise) and its pitch
// (the horizon moved down, in icon widths).
export function bank(t: number): number {
  "worklet";
  if (t < OUT_MS) return BANK_DEG * easeInOut(phase(t, 0, OUT_MS));
  return BANK_DEG * (1 - settle(phase(t, OUT_MS, ROLL_END_MS)));
}

export function pitch(t: number): number {
  "worklet";
  if (t < OUT_MS) return PITCH * easeInOut(phase(t, 0, OUT_MS));
  return PITCH * (1 - settle(phase(t, OUT_MS, ROLL_END_MS)));
}

// The moment the wings come level (the roll-out's first pass through 0).
export const LEVEL_MS = OUT_MS + ARRIVE_U * (ROLL_END_MS - OUT_MS);

// A light's flash as something lands at `at` (ms): up quickly, down slowly,
// leaving it lit a little (`rest`) until the splash fades.
export function flash(t: number, at: number, rest: number): number {
  "worklet";
  if (t < at - 160) return 0;
  const d = (t - at) / (t < at ? 110 : 260);
  return clamp01(Math.exp(-d * d) + rest * phase(t, at, at + 300));
}

// The glows' light, piece by piece (0 to 1).
export function glow(t: number, piece: Piece | "bar"): number {
  "worklet";
  if (piece === "bar") return flash(t, LEVEL_MS, 0.25);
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

// The phone's taps as the pieces land: light for the wings and the track
// index, medium for the square, heavy for the bird, and the selection tick
// as the wings come level.
export type Tap = "light" | "medium" | "heavy" | "tick";
export function taps(): { at: number; tap: Tap }[] {
  return [
    { at: LEVEL_MS, tap: "tick" as const },
    { at: arrival("wings"), tap: "light" as const },
    { at: arrival("square"), tap: "medium" as const },
    { at: arrival("track"), tap: "light" as const },
    { at: arrival("bird"), tap: "heavy" as const },
  ].sort((a, b) => a.at - b.at);
}
