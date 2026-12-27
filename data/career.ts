// The Career: a type rating's ladder of landings (13 Dec 2026, the plan's
// "Fun and progression" row, Phase 2). Each level is the Challenge's
// 340 ft start in its own wind and cloud, or a memory-item drill; its
// stars are thresholds on the report's score. Levels open in order, a
// star on the one before; a chapter also needs its gate, stars won in the
// chapter before. A career landing never ranks; the flare cue (Base
// training) is the only help the game gives, and only there. Read by
// components/progress/career.ts; the game takes a level by
// `mode=career&level=<id>` (a drill's level by `mode=drill&failure=…&level=…`).
import type { FailureId } from "@/sim/failures/types";
import type { StarScores } from "./feel";
import type { WindSetting } from "@/sim/world/wind";

export type ChapterId = "base" | "crosswind" | "lowvis" | "nonnormal" | "linecheck";

export type Chapter = {
  id: ChapterId;
  title: string;
  blurb: string;
  gate: number; // stars won in the chapter before, to open it
};

export type CareerLevel = {
  id: string;
  chapter: ChapterId;
  title: string;
  brief: string; // what the level asks for, in a training captain's words
  wind?: WindSetting; // the tower's wind; calm if absent
  ceilingFt?: number; // the cloud base; none if absent
  drill?: FailureId; // a memory-item drill in place of a landing
  flareCue?: true; // FLARE and RETARD shown over the windshield
  stars: StarScores; // the scores for one to five stars
};

// Under the Challenge's thresholds (data/feel.ts), more so while the
// conditions are hard. Lowered on 25 Dec 2026 with the landing's stricter
// score (sim/game/landing.ts), so that a first star is about as easy as it
// was. Out of five since 27 Dec 2026 (the user), three before: the first
// where it was, a landing that had two now has three and one that had three
// four at least, so nobody loses a star.
const EASY = [25, 40, 55, 70, 85] as const;
const NORMAL = [30, 45, 60, 75, 90] as const;
const HARD = [20, 35, 50, 65, 80] as const;
// The memory-item drills' own score, which did not change.
const DRILL = [40, 60, 75, 85, 95] as const;

// The gates ask of a pilot what they did with three stars a level: whoever
// had a chapter open still has.
export const CHAPTERS: readonly Chapter[] = [
  { id: "base", title: "Base training", blurb: "Calm air, the flare cued for you.", gate: 0 },
  { id: "crosswind", title: "Crosswind", blurb: "Crab on final, decrab in the flare.", gate: 6 },
  { id: "lowvis", title: "Low visibility", blurb: "Raw data in cloud, down to the minimum.", gate: 8 },
  { id: "nonnormal", title: "Non-normals", blurb: "Memory items when it goes wrong.", gate: 6 },
  { id: "linecheck", title: "Line check", blurb: "Everything at once. Sign it off.", gate: 5 },
];

export const LEVELS: readonly CareerLevel[] = [
  {
    id: "base-1",
    chapter: "base",
    title: "First touchdown",
    brief: "Keep the bird on the glide path. At FLARE, ease the stick back; at RETARD, levers to idle.",
    flareCue: true,
    stars: EASY,
  },
  {
    id: "base-2",
    chapter: "base",
    title: "On the centreline",
    brief: "The same, with the nose wheel on the centreline. Small corrections, early.",
    flareCue: true,
    stars: EASY,
  },
  {
    id: "base-3",
    chapter: "base",
    title: "A light breeze",
    brief: "A headwind of 8 kt: a little more power on final, the same flare.",
    wind: { fromDeg: 330, speedKt: 8 },
    flareCue: true,
    stars: EASY,
  },
  {
    id: "base-4",
    chapter: "base",
    title: "Solo",
    brief: "No cue this time. Flare at about 30 ft (45 in the A350), retard at 20.",
    stars: NORMAL,
  },
  {
    id: "xw-10",
    chapter: "crosswind",
    title: "10 knots across",
    brief: "Wind from the left. Crab into it on final; rudder to line up in the flare.",
    wind: { fromDeg: 260, speedKt: 10 },
    stars: NORMAL,
  },
  {
    id: "xw-15",
    chapter: "crosswind",
    title: "15 from the right",
    brief: "The other side. Keep the wings nearly level as you decrab.",
    wind: { fromDeg: 80, speedKt: 15 },
    stars: NORMAL,
  },
  {
    id: "xw-20",
    chapter: "crosswind",
    title: "20 knots, light chop",
    brief: "Light turbulence with it. Fly the trend, not every bump.",
    wind: { fromDeg: 270, speedKt: 20, turbulence: "LIGHT" },
    stars: EASY,
  },
  {
    id: "xw-25",
    chapter: "crosswind",
    title: "25 knots across",
    brief: "Near the limit for many operators. Firm and on the centreline beats a long float.",
    wind: { fromDeg: 70, speedKt: 25, turbulence: "LIGHT" },
    stars: HARD,
  },
  {
    id: "xw-gust",
    chapter: "crosswind",
    title: "Gusting 25",
    brief: "15 gusting 25. Let the autothrust handle the gusts: don't chase the speed.",
    wind: { fromDeg: 280, speedKt: 15, gustKt: 25, turbulence: "LIGHT" },
    stars: HARD,
  },
  {
    id: "lv-500",
    chapter: "lowvis",
    title: "Ragged cloud",
    brief: "A 500 ft cloud base: you start under it. Lights first, then the runway.",
    ceilingFt: 500,
    stars: NORMAL,
  },
  {
    id: "lv-300",
    chapter: "lowvis",
    title: "Into the murk",
    brief: "You start in cloud. Fly the ILS on raw data until you break out at 300 ft.",
    ceilingFt: 300,
    stars: NORMAL,
  },
  {
    id: "lv-250",
    chapter: "lowvis",
    title: "At the minimum",
    brief: "Breaking out at 250 ft, just above the 205 ft DA, with a little crosswind.",
    ceilingFt: 250,
    wind: { fromDeg: 290, speedKt: 8 },
    stars: EASY,
  },
  {
    id: "nn-brakes",
    chapter: "nonnormal",
    title: "Loss of braking",
    brief: "A normal landing, until the brakes go. Memory items, in order.",
    drill: "LOSS_OF_BRAKING",
    stars: DRILL,
  },
  {
    id: "nn-sink",
    chapter: "nonnormal",
    title: "Sink rate",
    brief: "SINK RATE on final: correct the flight path, or go around.",
    drill: "GPWS_SINK_RATE",
    stars: DRILL,
  },
  {
    id: "nn-windshear",
    chapter: "nonnormal",
    title: "Windshear",
    brief: "WINDSHEAR, WINDSHEAR, WINDSHEAR. TOGA and fly the escape.",
    drill: "WINDSHEAR",
    stars: DRILL,
  },
  {
    id: "lc-1",
    chapter: "linecheck",
    title: "Gusts and cloud",
    brief: "260/15G25 under a 400 ft base. A check captain is watching.",
    wind: { fromDeg: 250, speedKt: 15, gustKt: 25, turbulence: "LIGHT" },
    ceilingFt: 400,
    stars: HARD,
  },
  {
    id: "lc-2",
    chapter: "linecheck",
    title: "Rough day",
    brief: "20 kt from the right, moderate turbulence, cloud at 300 ft.",
    wind: { fromDeg: 60, speedKt: 20, turbulence: "MODERATE" },
    ceilingFt: 300,
    stars: HARD,
  },
  {
    id: "lc-3",
    chapter: "linecheck",
    title: "Command upgrade",
    brief: "25 gusting 35 across, cloud at 250 ft. Land it, and the left seat is yours.",
    wind: { fromDeg: 270, speedKt: 25, gustKt: 35, turbulence: "MODERATE" },
    ceilingFt: 250,
    stars: HARD,
  },
];
