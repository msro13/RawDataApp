// The memory items worked through in the 3D cockpit (28 Dec 2026, the user:
// "I want to show the flow of the required actions during each memory in the
// 3d cockpit. As an option, the user can practice the memory item flying the
// plane"): for each card of data/memoryitems.ts, the situations it covers,
// and in each what is looked at and done, one action after the other, on
// which control and by whom, and what the aircraft does about it.
//
// The words are the card's: a step names its line there ([block, step]) and
// adds none of its own but `part`, where one line is worked on two controls.
// The figures (heights, speeds, pitch) only set the scene; those that the
// manuals give (15°/TOGA, 10°/CLB, 5°/CLB, 17.5°, 1 000 PSI) are the card's
// too. components/memoryflow plays them; tested in
// components/__tests__/memoryFlow.test.ts. Pure data.
import type { Phrase } from "@/sim/aircraft/aural";
import type { FailureId } from "@/sim/failures/types";

import type { CardActor } from "./memoryitems";

// What the eye goes to: ahead, the displays, or a control.
export type FlowControl =
  | "AHEAD" | "PFD" | "ND"
  | "STICK" | "AP_OFF" // the takeover pushbutton on it
  | "LEVERS" | "SPEEDBRAKE" | "FLAPS" | "GEAR"
  | "AP" | "FD" | "ATHR" | "SPD" | "HDG" | "ALT"
  | "MASK" | "SIGNS" | "PA" | "VHF"
  | "ASKID" | "PEDALS" | "PRESS" | "PARK"
  | "SEAT";

// The aircraft and its flight deck. Numbers move from one value to the next,
// the rest change as the control is worked.
export type Craft = {
  altFt: number; // where it starts; after that the V/S has it
  outNm: number; // likewise, from the threshold; past it, negative
  vsFpm: number;
  iasKt: number;
  hdgDeg: number; // right of the runway's course
  pitchDeg: number;
  bankDeg: number;
  thrust: number; // the levers: −1 full reverse, 0 IDLE … 1 TOGA
  n1Pct: number;
  flaps: number; // the lever, 0–4
  gear: number; // the lever, 0 up, 1 down
  speedbrake: number;
  roll: number; // the sidestick, −1..1
  pull: number;
  signs: number; // switches: 0 or 1
  askid: number;
  park: number;
  mask: number;
  pedals: number; // the toe brakes
  psi: number; // the alternate brakes' pressure
  ground: boolean;
  ap: boolean;
  fd: boolean;
  athr: boolean;
  spd: number | null; // the FCU's; null: managed
  hdg: number | null;
  alt: number;
  vs: number | null;
  mode: readonly string[]; // the FMA's three columns
  vertical: string;
  lateral: string;
  voice: { say: Phrase; every?: number } | null; // every: s, again and again
  chime: boolean; // the continuous repetitive chime
  terrain: "CAUTION" | "WARNING" | null;
  windshear: boolean;
  ahead: "RED" | "AMBER" | null; // W/S AHEAD
  traffic: "TA" | "RA" | null;
  stall: boolean;
  wander: number; // the wrong speed's swing, kt
  ecam: readonly string[];
};

export type FlowStep = {
  at: readonly [number, number]; // the card's line: its block, its step
  part?: string; // what of the line is done here
  look: FlowControl;
  then?: FlowControl; // where the eye goes once it is done
  by?: Partial<Craft>; // what is done, and what comes of it
  over?: number; // s for the aircraft to get there (2)
  enter?: Partial<Craft>; // what happens before it, as the step begins
  nudge?: { roll?: number; pull?: number }; // the stick, there and back
  pulses?: number; // the parking brake on and off again
  touch?: false; // nothing to move: a check
  actor?: CardActor; // when not the card's
};

export type Flow = {
  id: string;
  card: string;
  title: string; // the situation, where a card has several
  cue: string; // how it begins
  callout?: false; // the card's callout is not for this one
  inCloud?: true;
  drill?: FailureId; // to fly it; else the card's first
  start: Craft;
  steps: readonly FlowStep[];
};

const CL = 25 / 45;
const MCT = 35 / 45;
const TOGA = { thrust: 1, n1Pct: 97, mode: ["MAN", "TOGA"] } as const;
const SRS = { vertical: "SRS", lateral: "GA TRK" } as const;

const AIRCRAFT: Craft = {
  altFt: 1400, outNm: 4.35, vsFpm: -720, iasKt: 137, hdgDeg: 0, pitchDeg: 2.8, bankDeg: 0,
  thrust: CL, n1Pct: 52, flaps: 4, gear: 1, speedbrake: 0, roll: 0, pull: 0,
  signs: 1, askid: 1, park: 0, mask: 0, pedals: 0, psi: 0,
  ground: false, ap: true, fd: true, athr: true, spd: null, hdg: null, alt: 3000, vs: null,
  mode: ["SPEED"], vertical: "G/S", lateral: "LOC",
  voice: null, chime: false, terrain: null, windshear: false, ahead: null, traffic: null, stall: false, wander: 0, ecam: [],
};
// On the ILS, coupled, in landing configuration.
const final = (o: Partial<Craft> = {}): Craft => ({ ...AIRCRAFT, ...o });
// Clean and level, away from the runway.
const level = (o: Partial<Craft> = {}): Craft => ({
  ...AIRCRAFT, altFt: 7000, outNm: 16, vsFpm: 0, iasKt: 250, hdgDeg: -50, pitchDeg: 3, n1Pct: 62, flaps: 0, gear: 0,
  alt: 7000, spd: 250, hdg: -50, vertical: "ALT", lateral: "HDG", ...o,
});
// On the runway with take-off thrust.
const rolling = (o: Partial<Craft> = {}): Craft => ({
  ...AIRCRAFT, altFt: 0, outNm: -0.08, vsFpm: 0, iasKt: 95, pitchDeg: 0, thrust: MCT, n1Pct: 88, flaps: 2,
  ground: true, ap: false, alt: 5000, mode: ["MAN", "FLX +52"], vertical: "SRS", lateral: "RWY", ...o,
});
const cruise = (o: Partial<Craft> = {}): Craft =>
  level({ altFt: 35000, outNm: 26, iasKt: 262, pitchDeg: 2.5, n1Pct: 84, alt: 35000, spd: null, hdg: null, vertical: "ALT CRZ", lateral: "NAV", mode: ["MACH"], ...o });

const REJECT = (at: readonly [number, number]): FlowStep[] => [
  { at, part: "Thrust levers idle", look: "LEVERS", by: { thrust: 0, n1Pct: 40, iasKt: 88, mode: [], vertical: "", athr: false }, over: 1.4 },
  { at, part: "Reversers max", look: "LEVERS", then: "AHEAD", by: { thrust: -1, n1Pct: 72, iasKt: 12 }, over: 5 },
];
const OUT_OF_IT: readonly FlowStep[] = [
  { at: [3, 0], look: "FLAPS", touch: false, by: { iasKt: 128, vsFpm: 300 } },
  { at: [3, 1], look: "PFD", touch: false, by: { iasKt: 139, vsFpm: 700 }, over: 3 },
  {
    at: [3, 2], look: "STICK", then: "PFD", enter: { windshear: false, iasKt: 152 },
    nudge: { pull: -0.35 }, by: { pull: 0, pitchDeg: 12.5, vsFpm: 1900, iasKt: 158 }, over: 3,
  },
];
const UNTRUE = { ecam: ["NAV ADR DISAGREE"], wander: 22 } as const;

export const MEMORY_FLOWS: readonly Flow[] = [
  // --- EGPWS ---------------------------------------------------------------
  {
    id: "pull-up",
    card: "egpws-warning",
    title: "PULL UP",
    cue: "In cloud, descending in a turn with the speedbrakes out",
    inCloud: true,
    start: level({
      altFt: 3200, outNm: 11, vsFpm: -1200, iasKt: 210, pitchDeg: -0.5, bankDeg: 14, n1Pct: 34, flaps: 1, speedbrake: 0.5, alt: 1500, vs: -1200,
      spd: 210, vertical: "V/S -1200", terrain: "WARNING", voice: { say: "TERRAIN AHEAD PULL UP", every: 3.4 },
    }),
    steps: [
      { at: [0, 0], look: "AP_OFF", by: { ap: false } },
      { at: [0, 1], look: "STICK", then: "PFD", by: { pull: 1, pitchDeg: 19, vsFpm: 2600, iasKt: 196 }, over: 3 },
      { at: [0, 2], look: "LEVERS", by: { ...TOGA, ...SRS, vsFpm: 3900, vs: null }, over: 2.5 },
      { at: [0, 3], look: "SPEEDBRAKE", by: { speedbrake: 0, vsFpm: 4400 } },
      { at: [0, 4], look: "STICK", then: "PFD", nudge: { roll: -0.55 }, by: { bankDeg: 0, vsFpm: 4600 } },
      {
        at: [1, 0], look: "STICK", then: "PFD", enter: { terrain: null, voice: null },
        by: { pull: 0, pitchDeg: 10, vsFpm: 2400, iasKt: 214 }, over: 3,
      },
      { at: [1, 1], look: "FLAPS", then: "PFD", by: { flaps: 0, iasKt: 228 }, over: 3 },
    ],
  },
  {
    id: "terrain-ahead",
    card: "egpws-cautions",
    title: "Terrain",
    cue: "Descending toward high ground",
    drill: "EGPWS",
    inCloud: true,
    start: level({
      altFt: 3000, outNm: 10, vsFpm: -900, iasKt: 200, pitchDeg: 1, n1Pct: 40, flaps: 1, alt: 1500, ap: false, vs: -900, spd: 200,
      vertical: "V/S -900", terrain: "CAUTION", voice: { say: "TERRAIN AHEAD", every: 4 },
    }),
    steps: [
      { at: [0, 1], look: "STICK", then: "PFD", nudge: { pull: 0.5 }, by: { pitchDeg: 7, vsFpm: 1400, iasKt: 192 }, over: 3 },
      { at: [0, 0], look: "LEVERS", then: "PFD", by: { ...TOGA, ...SRS, vs: null, pitchDeg: 13, vsFpm: 3000, terrain: null, voice: null }, over: 3 },
    ],
  },
  {
    id: "sink-rate",
    card: "egpws-cautions",
    title: "Sink rate",
    cue: "On final by hand, the descent too steep for the height",
    drill: "GPWS_SINK_RATE",
    start: final({
      altFt: 1050, outNm: 3, vsFpm: -1750, iasKt: 148, pitchDeg: -2.5, thrust: 0.2, n1Pct: 30, ap: false, athr: false, spd: 137,
      mode: [], voice: { say: "SINK RATE", every: 2.6 },
    }),
    steps: [
      { at: [0, 2], part: "Pitch", look: "STICK", then: "PFD", nudge: { pull: 0.45 }, by: { pitchDeg: 3, vsFpm: -650, iasKt: 141 }, over: 2.6 },
      { at: [0, 2], part: "Thrust", look: "LEVERS", then: "PFD", enter: { voice: null }, by: { thrust: 0.46, n1Pct: 53, iasKt: 138, vsFpm: -720 } },
    ],
  },
  {
    id: "too-low-gear",
    card: "egpws-cautions",
    title: "Too low, gear",
    cue: "Below 500 ft with the gear still up",
    drill: "GPWS_TOO_LOW_GEAR",
    start: final({ altFt: 480, outNm: 1.35, iasKt: 143, pitchDeg: 4, n1Pct: 46, flaps: 3, gear: 0, ap: false, voice: { say: "TOO LOW GEAR", every: 2.8 } }),
    steps: [
      { at: [0, 3], part: "Thrust levers TOGA", look: "LEVERS", by: { ...TOGA, ...SRS, vsFpm: -300 } },
      { at: [0, 3], part: "Rotate, follow the SRS", look: "STICK", then: "PFD", enter: { voice: null }, nudge: { pull: 0.6 }, by: { pitchDeg: 15, vsFpm: 2100, iasKt: 146 }, over: 3 },
    ],
  },
  {
    id: "glide-slope",
    card: "egpws-cautions",
    title: "Glide slope",
    cue: "On final by hand, well below the glideslope",
    drill: "GPWS_GLIDE_SLOPE",
    start: final({ altFt: 720, outNm: 2.95, vsFpm: -780, ap: false, voice: { say: "GLIDE SLOPE", every: 3 } }),
    steps: [
      { at: [0, 4], look: "STICK", then: "PFD", nudge: { pull: 0.4 }, by: { pitchDeg: 5.5, vsFpm: 60, voice: null, n1Pct: 61 }, over: 2.4 },
    ],
  },
  // --- Windshear -----------------------------------------------------------
  {
    id: "windshear-airborne",
    card: "windshear",
    title: "Airborne",
    cue: "On final, the speed falling away",
    start: final({ altFt: 900, outNm: 2.6, iasKt: 126, vsFpm: -1300, windshear: true, voice: { say: "WINDSHEAR" } }),
    steps: [
      { at: [2, 0], look: "LEVERS", then: "PFD", by: { ...TOGA, ...SRS, vsFpm: -500, iasKt: 122 } },
      { at: [2, 1], look: "AP", touch: false, by: { pitchDeg: 12, vsFpm: 100 } },
      { at: [2, 2], look: "PFD", touch: false, by: { pitchDeg: 17.5, vsFpm: 500, iasKt: 124 }, over: 3 },
      ...OUT_OF_IT,
    ],
  },
  {
    id: "windshear-before-v1",
    card: "windshear",
    title: "Before V1",
    cue: "On the takeoff run, large speed changes",
    callout: false,
    start: rolling({ wander: 14 }),
    steps: REJECT([0, 0]),
  },
  {
    id: "windshear-after-v1",
    card: "windshear",
    title: "After V1",
    cue: "On the takeoff run past V1, the speed falling",
    start: rolling({ iasKt: 126, outNm: -0.45, wander: 6 }),
    steps: [
      { at: [1, 0], look: "LEVERS", by: { ...TOGA, iasKt: 131 } },
      {
        at: [1, 1], look: "STICK", then: "AHEAD", nudge: { pull: 0.6 },
        by: { ground: false, wander: 0, pitchDeg: 13, vsFpm: 900, iasKt: 134, lateral: "NAV" }, over: 3.2,
      },
      { at: [1, 2], look: "PFD", touch: false, enter: { windshear: true, voice: { say: "WINDSHEAR" } }, by: { pitchDeg: 17.5, vsFpm: 500, iasKt: 125 }, over: 3 },
      ...OUT_OF_IT,
    ],
  },
  {
    id: "ahead-landing",
    card: "windshear-ahead",
    title: "Red, landing",
    cue: "Windshear on the final ahead",
    start: final({ altFt: 1150, outNm: 3.45, ahead: "RED", voice: { say: "GO AROUND WINDSHEAR AHEAD" } }),
    steps: [
      { at: [3, 0], part: "Thrust levers TOGA", look: "LEVERS", then: "PFD", by: { ...TOGA, ...SRS, pitchDeg: 14, vsFpm: 1500 }, over: 3 },
      { at: [3, 0], part: "Flaps one step", look: "FLAPS", actor: "PM", by: { flaps: 3, iasKt: 144 } },
      { at: [3, 0], part: "Gear up", look: "GEAR", actor: "PM", by: { gear: 0, vsFpm: 2100 } },
      { at: [3, 1], look: "AP", touch: false },
    ],
  },
  {
    id: "ahead-airborne",
    card: "windshear-ahead",
    title: "Red, airborne",
    cue: "Just after takeoff, windshear ahead",
    callout: false,
    start: rolling({ altFt: 420, outNm: -1.6, ground: false, iasKt: 150, vsFpm: 1900, pitchDeg: 14, gear: 0, ap: true, lateral: "NAV", ahead: "RED" }),
    steps: [
      { at: [2, 0], look: "LEVERS", then: "PFD", by: { ...TOGA, vsFpm: 2500 } },
      { at: [2, 1], look: "AP", touch: false },
      { at: [2, 2], look: "PFD", touch: false, by: { pitchDeg: 16, vsFpm: 2700, iasKt: 153 } },
    ],
  },
  {
    id: "ahead-run",
    card: "windshear-ahead",
    title: "Red, takeoff run",
    cue: "Below 100 kt on the takeoff run",
    callout: false,
    start: rolling({ iasKt: 84, outNm: -0.05, ahead: "RED" }),
    steps: REJECT([1, 0]),
  },
  {
    id: "ahead-before",
    card: "windshear-ahead",
    title: "Red, before takeoff",
    cue: "Lined up, windshear on the departure path",
    callout: false,
    start: rolling({ iasKt: 0, outNm: -0.03, thrust: 0, n1Pct: 21, mode: [], vertical: "", athr: false, park: 1, ahead: "RED" }),
    steps: [{ at: [0, 0], look: "ND", then: "AHEAD", touch: false }],
  },
  {
    id: "ahead-amber",
    card: "windshear-ahead",
    title: "Amber, approach",
    cue: "Windshear near the approach: precautions, not memory items",
    callout: false,
    start: final({
      altFt: 2300, outNm: 7.2, iasKt: 160, pitchDeg: 4, flaps: 2, spd: 160, ap: false, fd: false, vertical: "", lateral: "", n1Pct: 50,
      ahead: "AMBER", voice: { say: "MONITOR RADAR DISPLAY" },
    }),
    steps: [
      { at: [4, 0], look: "ND", touch: false },
      { at: [4, 1], look: "AHEAD", touch: false },
      { at: [4, 2], look: "FLAPS", actor: "PM", by: { flaps: 3, pitchDeg: 3.4 } },
      { at: [4, 3], look: "SPD", by: { spd: null, iasKt: 143 }, over: 4 },
      { at: [4, 4], look: "FD", actor: "PM", by: { fd: true, vertical: "G/S", lateral: "LOC" } },
      { at: [4, 5], look: "AP", then: "PFD", by: { ap: true } },
    ],
  },
  // --- TCAS ----------------------------------------------------------------
  {
    id: "tcas-ra",
    card: "tcas",
    title: "TA, then RA",
    cue: "Level at 7,000 ft, traffic closing",
    start: level({ traffic: "TA", voice: { say: "TRAFFIC TRAFFIC" } }),
    steps: [
      { at: [0, 0], look: "ND", touch: false },
      { at: [1, 0], look: "AP_OFF", enter: { traffic: "RA", voice: { say: "CLIMB CLIMB", every: 5 } }, by: { ap: false } },
      { at: [1, 1], look: "FD", by: { fd: false, vertical: "", lateral: "" } },
      { at: [1, 2], look: "STICK", then: "PFD", nudge: { pull: 0.45 }, by: { pitchDeg: 6.2, vsFpm: 1750, voice: null, iasKt: 247 }, over: 2.6 },
      { at: [1, 3], look: "PFD", touch: false },
      { at: [1, 4], look: "PFD", touch: false },
      { at: [1, 5], look: "VHF" },
      {
        at: [3, 0], look: "AP", then: "PFD", enter: { traffic: null, voice: { say: "CLEAR OF CONFLICT" } },
        by: { ap: true, fd: true, pitchDeg: 1, vsFpm: -800, vs: -800, vertical: "V/S -800", lateral: "HDG", iasKt: 250 }, over: 3,
      },
    ],
  },
  {
    id: "tcas-final",
    card: "tcas",
    title: "CLIMB RA on final",
    cue: "On the ILS, traffic crossing the final below",
    start: final({ altFt: 1500, outNm: 4.6, traffic: "RA", voice: { say: "CLIMB CLIMB", every: 5 } }),
    steps: [
      { at: [1, 0], look: "AP_OFF", by: { ap: false } },
      { at: [1, 1], look: "FD", by: { fd: false, vertical: "", lateral: "" } },
      { at: [2, 0], part: "Thrust levers TOGA", look: "LEVERS", by: { ...TOGA, vsFpm: 200 } },
      { at: [2, 0], part: "V/S to the green", look: "STICK", then: "PFD", nudge: { pull: 0.6 }, by: { pitchDeg: 11, vsFpm: 1800, voice: null }, over: 2.6 },
    ],
  },
  // --- Unreliable speed ----------------------------------------------------
  {
    id: "speed-low",
    card: "unreliable-speed",
    title: "After takeoff",
    cue: "Just airborne, the speeds disagree",
    start: rolling({ altFt: 500, outNm: -1.7, ground: false, iasKt: 152, vsFpm: 1900, pitchDeg: 13, ap: true, lateral: "NAV", ...UNTRUE }),
    steps: [
      { at: [0, 0], part: "AP", look: "AP_OFF", by: { ap: false } },
      { at: [0, 0], part: "FDs", look: "FD", by: { fd: false, vertical: "", lateral: "" } },
      { at: [0, 1], look: "ATHR", by: { athr: false } },
      { at: [1, 0], part: "TOGA", look: "LEVERS", by: { ...TOGA } },
      { at: [1, 0], part: "15°", look: "STICK", then: "PFD", nudge: { pull: 0.3 }, by: { pitchDeg: 15, vsFpm: 2300 } },
      { at: [2, 0], look: "FLAPS", touch: false },
      { at: [2, 2], look: "SPEEDBRAKE", touch: false },
      { at: [2, 3], look: "GEAR", by: { gear: 0, vsFpm: 2600 } },
      { at: [3, 0], look: "STICK", then: "PFD", nudge: { pull: -0.3 }, by: { pitchDeg: 5, vsFpm: 0, thrust: CL, n1Pct: 60, mode: [] }, over: 3 },
    ],
  },
  {
    id: "speed-below-100",
    card: "unreliable-speed",
    title: "Below FL 100",
    cue: "In landing configuration, the speeds disagree",
    start: level({
      altFt: 3500, outNm: 9, iasKt: 140, vsFpm: 0, pitchDeg: 5, flaps: 4, gear: 1, hdgDeg: 0, hdg: null, spd: null, alt: 3500, ap: true,
      lateral: "LOC", mode: ["SPEED"], ...UNTRUE,
    }),
    steps: [
      { at: [0, 0], part: "AP", look: "AP_OFF", by: { ap: false } },
      { at: [0, 0], part: "FDs", look: "FD", by: { fd: false, vertical: "", lateral: "" } },
      { at: [0, 1], look: "ATHR", by: { athr: false, mode: [] } },
      { at: [1, 1], part: "CLB: the levers in CL", look: "LEVERS", touch: false, by: { n1Pct: 87 } },
      { at: [1, 1], part: "10°", look: "STICK", then: "PFD", nudge: { pull: 0.35 }, by: { pitchDeg: 10, vsFpm: 1500 } },
      { at: [2, 1], look: "FLAPS", by: { flaps: 3, vsFpm: 1700 } },
      { at: [2, 2], look: "SPEEDBRAKE", touch: false },
      { at: [2, 3], look: "GEAR", by: { gear: 0, vsFpm: 2100 } },
      { at: [3, 0], look: "STICK", then: "PFD", nudge: { pull: -0.3 }, by: { pitchDeg: 5, vsFpm: 0, n1Pct: 60, thrust: 0.42 }, over: 3 },
    ],
  },
  {
    id: "speed-above-100",
    card: "unreliable-speed",
    title: "Above FL 100",
    cue: "Descending clean in cloud, the speeds disagree",
    inCloud: true,
    start: level({ altFt: 15000, outNm: 22, iasKt: 280, vsFpm: -1500, pitchDeg: 0, n1Pct: 36, speedbrake: 0.5, alt: 11000, vs: -1500, vertical: "V/S -1500", spd: 280, ...UNTRUE }),
    steps: [
      { at: [0, 0], part: "AP", look: "AP_OFF", by: { ap: false } },
      { at: [0, 0], part: "FDs", look: "FD", by: { fd: false, vertical: "", lateral: "", vs: null } },
      { at: [0, 1], look: "ATHR", by: { athr: false, mode: [] } },
      { at: [1, 2], part: "CLB: the levers in CL", look: "LEVERS", touch: false, by: { n1Pct: 89 } },
      { at: [1, 2], part: "5°", look: "STICK", then: "PFD", nudge: { pull: 0.35 }, by: { pitchDeg: 5, vsFpm: 1300 } },
      { at: [2, 0], look: "FLAPS", touch: false },
      { at: [2, 2], look: "SPEEDBRAKE", by: { speedbrake: 0, vsFpm: 1700 } },
      { at: [2, 3], look: "GEAR", touch: false },
      { at: [3, 0], look: "STICK", then: "PFD", nudge: { pull: -0.25 }, by: { pitchDeg: 2.5, vsFpm: 0, thrust: 0.4, n1Pct: 68 }, over: 3 },
    ],
  },
  // --- Stall ---------------------------------------------------------------
  {
    id: "stall",
    card: "stall-recovery",
    title: "In flight",
    cue: "Clean, slow, in a turn with the speedbrakes out",
    start: level({
      altFt: 8000, outNm: 17, iasKt: 146, vsFpm: -1900, pitchDeg: 9, bankDeg: 18, thrust: 0, n1Pct: 28, speedbrake: 0.5, ap: false, fd: false, athr: false,
      mode: [], vertical: "", lateral: "", stall: true, voice: { say: "STALL", every: 1.9 },
    }),
    steps: [
      { at: [0, 0], look: "STICK", then: "PFD", by: { pull: -0.6, pitchDeg: -7, vsFpm: -3600, iasKt: 176 }, over: 3.2 },
      { at: [0, 1], look: "STICK", then: "PFD", nudge: { roll: -0.6 }, by: { bankDeg: 0, iasKt: 192 } },
      { at: [1, 0], look: "LEVERS", enter: { stall: false, voice: null, pull: 0 }, by: { thrust: CL, n1Pct: 84, iasKt: 206 }, over: 3.6 },
      { at: [1, 1], look: "SPEEDBRAKE", by: { speedbrake: 0, iasKt: 216 } },
      { at: [1, 2], look: "STICK", then: "PFD", nudge: { pull: 0.35 }, by: { pitchDeg: 7, vsFpm: 1300, iasKt: 214 }, over: 3.6 },
      { at: [2, 0], look: "FLAPS", actor: "PM", by: { flaps: 1 } },
    ],
  },
  {
    id: "stall-liftoff",
    card: "stall-liftoff",
    title: "At lift-off",
    cue: "The wheels leave the runway",
    start: rolling({ altFt: 45, outNm: -0.95, ground: false, iasKt: 141, vsFpm: 700, pitchDeg: 9, bankDeg: 5, lateral: "NAV", stall: true, voice: { say: "STALL", every: 1.9 } }),
    steps: [
      { at: [0, 0], look: "LEVERS", by: { ...TOGA, vsFpm: 1200 } },
      { at: [0, 1], look: "STICK", then: "PFD", nudge: { pull: 0.4 }, by: { pitchDeg: 15, vsFpm: 2200, iasKt: 148 }, over: 2.6 },
      { at: [0, 2], look: "STICK", then: "PFD", nudge: { roll: -0.35 }, by: { bankDeg: 0, stall: false, voice: null, vsFpm: 2500 } },
    ],
  },
  // --- The others ----------------------------------------------------------
  {
    id: "emer-descent",
    card: "emer-descent",
    title: "In cruise",
    cue: "FL 350, the cabin altitude climbing",
    start: cruise({ signs: 0, chime: true, ecam: ["CAB PR EXCESS CAB ALT"] }),
    steps: [
      { at: [0, 0], look: "MASK", by: { mask: 1 } },
      { at: [0, 1], look: "PA", enter: { chime: false } },
      { at: [0, 2], look: "SIGNS", by: { signs: 1 } },
      { at: [0, 3], part: "ALT, turn and pull", look: "ALT", by: { alt: 10000, vertical: "OP DES", mode: ["THR IDLE"], n1Pct: 30, pitchDeg: -2, vsFpm: -2600 }, over: 3 },
      { at: [0, 3], part: "HDG, turn and pull", look: "HDG", by: { hdg: -20, lateral: "HDG", bankDeg: 20, hdgDeg: -38 }, over: 3 },
      { at: [0, 3], part: "SPD, pull", look: "SPD", by: { spd: 300, iasKt: 274, pitchDeg: -4, vsFpm: -3800, hdgDeg: -26 }, over: 3 },
      // The A/THR on, as the card's note has it: THR IDLE is checked.
      { at: [0, 4], look: "LEVERS", then: "PFD", touch: false, by: { n1Pct: 28, bankDeg: 0, hdgDeg: -20, iasKt: 286 }, over: 3 },
      { at: [0, 5], look: "SPEEDBRAKE", then: "PFD", by: { speedbrake: 1, vsFpm: -6400, pitchDeg: -7, iasKt: 296 }, over: 3.4 },
    ],
  },
  {
    id: "loss-of-braking",
    card: "loss-of-braking",
    title: "Landing roll",
    cue: "Braking after touchdown, and no deceleration",
    start: rolling({
      iasKt: 116, outNm: -0.6, thrust: -0.3, n1Pct: 34, flaps: 4, speedbrake: 0, mode: [], vertical: "", lateral: "", fd: true, athr: false, pedals: 0.85, alt: 3000,
    }),
    steps: [
      { at: [0, 0], look: "LEVERS", by: { thrust: -1, n1Pct: 74, iasKt: 104 }, over: 3 },
      { at: [0, 1], look: "PEDALS", by: { pedals: 0, iasKt: 98 } },
      { at: [0, 2], look: "ASKID", by: { askid: 0, iasKt: 92 } },
      { at: [0, 3], look: "PEDALS", by: { pedals: 0.55, psi: 700, iasKt: 78 }, over: 3 },
      { at: [0, 4], look: "PRESS", touch: false, by: { psi: 1000, iasKt: 58 }, over: 3 },
      { at: [1, 0], look: "PARK", then: "AHEAD", enter: { pedals: 0, psi: 0 }, pulses: 3, by: { iasKt: 18, thrust: 0, n1Pct: 24 }, over: 4.2 },
    ],
  },
  {
    id: "incapacitation",
    card: "crew-incapacitation",
    title: "In flight",
    cue: "The other pilot does not answer; the autopilot flies",
    start: cruise(),
    steps: [
      { at: [0, 0], look: "PA" },
      { at: [0, 1], look: "SEAT", touch: false },
      { at: [0, 2], look: "SEAT", touch: false },
      { at: [0, 3], look: "PA" },
    ],
  },
];

export const flowsOf = (card: string): readonly Flow[] => MEMORY_FLOWS.filter((f) => f.card === card);
export const flowById = (id: string | undefined): Flow | undefined => MEMORY_FLOWS.find((f) => f.id === id);
