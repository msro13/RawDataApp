// The landing report's picture and its points, worked out of what the game
// records (23 Dec 2026, the user chose the design; ChallengeReport.tsx):
// the flare's path against the distance down the runway, where its labels
// have room, and what each figure cost. Pure; drawn by RunwayPicture.tsx,
// tested in components/__tests__/runwayTrace.test.ts.
import type { LandingReport, Touchdown } from "@/sim/game/landing";
import { TAIL_STRIKE, TOUCHDOWN_ZONE_M } from "@/sim/game/landing";
import type { ReplayTrack } from "@/sim/game/replay";
import type { Verdict } from "@/sim/game/score";
import { FT_TO_M } from "@/sim/units";
import { runwayFrame, type RunwayILS } from "@/sim/world/ils";
import { SCENERY_ILS } from "@/sim/world/runways";

import type { CelebrationKind } from "./celebration";
import { isGameLanding, type LandingEntry } from "./history";

export type TracePoint = { d: number; h: number }; // m past the threshold, m the wheels are over the runway
export type Point = { x: number; y: number };

const EVERY = 6; // of the replay's frames, 30 a second

// The wheels' path, from the film's start to where they stay down: past the
// touchdown only while a bounce lasts.
export function traceOf(track: ReplayTrack | null, ils: RunwayILS = SCENERY_ILS): TracePoint[] {
  if (!track) return [];
  const td = track.frames.findIndex((f) => f.t >= 0);
  if (td < 1) return [];
  const floor = track.frames[td].h;
  let end = td;
  if (!track.crashed) {
    for (let k = td + 1; k < track.frames.length; k++) if (!track.frames[k].wheels) end = k + 1;
    end = Math.min(end, track.frames.length - 1);
  }
  return track.frames
    .slice(0, end + 1)
    .filter((_, k) => k % EVERY === 0 || k === td || k === end)
    .map((f) => ({ d: -runwayFrame({ x: f.n, y: f.e }, ils).along_m, h: Math.max(0, f.h - floor) }));
}

// ---- The picture's scale ----

export const GROUND_Y = 112; // the runway seen from the side
export const STRIP_Y = 176; // its middle, seen from above
export const STRIP_HALF = 26;
export const PICTURE_H = 230;
const TOP_Y = 12;
const PAD_X = 26; // the threshold, from the left
const EDGE = 20; // the labels, from the right
const SHOWN_M = 800;
const OVER_FLARE_FT = 10; // room over the height the flare begins at
const LATERAL = 0.9; // px a metre off the centreline: wider than the length's scale

export type Scale = { from: number; to: number; k: number; x: (d: number) => number; y: (h: number) => number; across: (c: number) => number };

// Whether the touchdown was at the runway at all: a crash miles off it, or
// a way short, has no picture.
const NEAR_M = { short: 600, aside: 150 };
export const onPicture = (td: Pick<Touchdown, "distM" | "centreM">) => td.distM > -NEAR_M.short && Math.abs(td.centreM) < NEAR_M.aside;

// 800 m of runway, and more for a longer landing or one short of it.
export function scaleOf(w: number, distM: number, traces: readonly (readonly TracePoint[])[], flareFt = 30): Scale {
  const from = Math.min(0, distM - 60);
  const to = Math.max(SHOWN_M, distM + 110);
  const top = Math.max((flareFt + OVER_FLARE_FT) * FT_TO_M, ...traces.flat().map((p) => p.h));
  const k = (w - PAD_X) / (to - from);
  return {
    from,
    to,
    k,
    x: (d) => PAD_X + (d - from) * k,
    y: (h) => GROUND_Y - (h / top) * (GROUND_Y - TOP_Y),
    across: (c) => STRIP_Y + Math.max(5 - STRIP_HALF, Math.min(STRIP_HALF - 5, c * LATERAL)),
  };
}

// The strokes of a dashed line along a path: `on` drawn, `off` left out.
export function dashesOf(line: readonly Point[], on: number, off: number): [Point, Point][] {
  const out: [Point, Point][] = [];
  let run = 0; // into the pattern
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1];
    const b = line[k];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const at = (s: number): Point => ({ x: a.x + ((b.x - a.x) * s) / length, y: a.y + ((b.y - a.y) * s) / length });
    let s = 0;
    while (length - s > 1e-6) {
      const drawn = run < on;
      const step = Math.min(length - s, (drawn ? on : on + off) - run);
      if (drawn) out.push([at(s), at(s + step)]);
      s += step;
      run += step;
      if (run >= on + off - 1e-6) run = 0;
    }
  }
  return out;
}

// The landing game's touchdowns before this one, the newest few: where on
// the runway.
const EARLIER = 8;
export function earlierOf(history: readonly LandingEntry[]): { distM: number; centreM: number }[] {
  return history
    .filter((e) => isGameLanding(e) && !e.report.crashed)
    .flatMap((e) => (e.td?.distM === undefined ? [] : [{ distM: e.td.distM, centreM: e.td.centreM }]))
    .slice(-EARLIER);
}

// ---- Its labels ----

export type Label = { x: number; y: number; w: number; h: number; align: "left" | "center" | "right" };

export const overlaps = (a: Label, b: Label) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const crosses = (l: Label, line: readonly Point[]) =>
  line.some((p, k) => {
    const q = line[k + 1] ?? p;
    // The chords are short: their ends and their middle tell.
    return [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }].some((r) => r.x > l.x - 3 && r.x < l.x + l.w + 3 && r.y > l.y - 2 && r.y < l.y + l.h + 2);
  });

// The first place with room for a w × h label by (x, y): clear of the
// lines and of the labels already there, inside the picture; null if none.
export function placeLabel(
  at: Point,
  size: { w: number; h: number },
  within: number,
  lines: readonly (readonly Point[])[],
  taken: readonly Label[]
): Label | null {
  const { w, h } = size;
  const places: Label[] = [];
  for (const up of [6, 14, 24, 36, 48, 62]) {
    const y = at.y - up - h;
    places.push({ x: at.x + 12, y, w, h, align: "left" });
    places.push({ x: at.x - 12 - w, y, w, h, align: "right" });
    places.push({ x: at.x - w / 2, y, w, h, align: "center" });
  }
  return (
    places.find((l) => l.x >= PAD_X && l.x + l.w <= within - 8 && l.y >= 0 && !lines.some((line) => crosses(l, line)) && !taken.some((t) => overlaps(l, t))) ?? null
  );
}

// A small line at the picture's right edge, or at its left where the
// touchdown's own mark (x, half its width) is in the way.
export function sideOf(x: number, half: number, w: number, textW: number): "left" | "right" {
  return x + half > w - EDGE - textW - 6 ? "left" : "right";
}
export const SIDE = { left: PAD_X + 6, right: EDGE } as const;

// ---- The touchdown's light ----

// The one colour in the picture: the app's own light on a Butter, a
// caution's yellow while something was lost, red for a hard landing, a tail
// strike or a crash (the verdicts' colours).
export type Glow = "light" | "fair" | "poor";
export const glowOf = (kind: CelebrationKind): Glow => (kind === "butter" ? "light" : kind === "hard" || kind === "tail" || kind === "crash" ? "poor" : "fair");

// ---- What cost points ----

export type Cost = { label: string; value: string; lost: number; verdict: Verdict };

// Shorter than in the whole list, to share a line with the points.
const SHORT: Record<string, ((td: Touchdown) => string) | undefined> = {
  Touchdown: (td) => (td.distM < 0 ? `${Math.round(-td.distM)} m short` : `${Math.round(td.distM)} m in`),
  Speed: (td) => {
    const off = Math.round(td.casKt - td.vappKt);
    return `${Math.round(td.casKt)} kt, ${Math.abs(off)} kt ${off < 0 ? "slow" : "fast"}`;
  },
};

// The figures that cost a point, a tail strike and then the costliest first, in whole points that
// add up to what the score is short of 100; none after a crash, which
// scores 0 whatever they say.
export function costsOf(report: LandingReport, td: Touchdown): Cost[] {
  if (report.crashed) return [];
  const items = report.items.filter((i) => i.lost > 0);
  const whole = items.map((i) => Math.floor(i.lost));
  let left = 100 - report.score - whole.reduce((a, n) => a + n, 0);
  const byRest = items.map((_, k) => k).sort((a, b) => items[b].lost - whole[b] - (items[a].lost - whole[a]) || a - b);
  for (const k of byRest) {
    if (left <= 0) break;
    whole[k]++;
    left--;
  }
  return items
    .map((i, k) => ({ label: i.label.replace(/ \(.*\)$/, ""), value: SHORT[i.label]?.(td) ?? i.value, lost: whole[k], verdict: i.verdict }))
    .filter((c) => c.lost > 0)
    .sort((a, b) => Number(b.label === TAIL_STRIKE) - Number(a.label === TAIL_STRIKE) || b.lost - a.lost);
}

// The picture in words, for VoiceOver.
export function pictureLabel(td: Touchdown): string {
  const off = Math.abs(td.centreM) < 0.5 ? "on the centreline" : `${Math.abs(td.centreM).toFixed(1)} metres ${td.centreM > 0 ? "right" : "left"} of the centreline`;
  const along = td.distM < 0 ? `${Math.round(-td.distM)} metres short of the runway` : `${Math.round(td.distM)} metres down the runway`;
  return `Touchdown at ${Math.round(td.sinkFpm)} feet per minute, ${along}, ${off}. Aim for ${TOUCHDOWN_ZONE_M[0]} to ${TOUCHDOWN_ZONE_M[1]} metres.`;
}
