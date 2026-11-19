// The failures the game can give: their memory items (steps, actors and
// refs from docs/extracts/abnormal/memory-items.md, the FCOM PRO-ABN and
// QRH pages), the callout chip, the drill's start (Home's Memory items) and
// where a surprise puts them on the chosen approach (the setup screen).
// The times and points are the game's estimates.
import type { GameStart } from "../headless/scenarios";
import { defaultILS, type RunwayILS } from "../world/ils";
import { microburstOnFinal } from "../world/microburst";
import { CALM } from "../world/wind";
import type { ItemSpec } from "./check";
import type { CalloutId, FailureId, FailurePlan } from "./types";

export type Drill = {
  id: FailureId;
  title: string; // the QRH's procedure title
  situation: string; // one line for the drill list
  ref: string;
  start: GameStart;
  ceilingFt: number | null; // the cloud base the windshield shows; null: none
  coreNm: number; // the microburst's core, from the threshold
  callout: CalloutId; // the one to tap
  distractors: [CalloutId, CalloutId];
  items: ItemSpec[];
};

const TOGA: ItemSpec["expect"] = { var: "toga", op: "==", value: true };

// Row 5-10 of the QRH's WINDSHEAR, airborne (PRO-ABN-80 p.407; QRH p.112).
const WINDSHEAR_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "WINDSHEAR TOGA",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583",
    kind: "reach",
    expect: { event: "callout:WINDSHEAR_TOGA" },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "toga",
    item: "THR LEVERS AT TOGA",
    value: "SET OR CONFIRM",
    actor: "PF",
    ref: "PRO-ABN-80 p.407; QRH p.112",
    kind: "reach",
    expect: TOGA,
    goodS: 2,
    fairS: 4,
    points: 30,
  },
  {
    id: "ap",
    item: "AP",
    value: "KEEP ON",
    actor: "PF",
    ref: "PRO-ABN-80 p.407; QRH p.112",
    kind: "keep",
    applies: { var: "ap", op: "==", value: true },
    expect: { var: "apDroppedByPilot", op: "==", value: false },
    points: 10,
  },
  {
    id: "srs",
    item: "SRS ORDERS",
    value: "FOLLOW",
    actor: "PF",
    ref: "PRO-ABN-80 p.407; QRH p.112",
    kind: "measure",
    points: 20,
  },
  {
    id: "config",
    item: "SLATS/FLAPS, GEAR",
    value: "DO NOT CHANGE UNTIL OUT OF WINDSHEAR",
    actor: "PF",
    ref: "PRO-ABN-80 p.407; QRH p.112",
    kind: "keep",
    expect: { var: "configSame", op: "==", value: true },
    points: 15,
  },
  {
    id: "monitor",
    item: "FLIGHT PATH AND SPEED",
    value: "CLOSELY MONITOR",
    actor: "PF",
    ref: "PRO-ABN-80 p.407; QRH p.112",
    kind: "info",
  },
  {
    id: "recover",
    item: "CLIMB",
    value: "RECOVER SMOOTHLY OUT OF WINDSHEAR",
    actor: "PF",
    ref: "PRO-ABN-80 p.407; QRH p.112",
    kind: "measure",
    points: 10,
  },
];

// W/S AHEAD red on landing (PRO-ABN-80 p.409; QRH p.113): go around, AP
// kept on, the SRS followed; the configuration may change as usual,
// provided the shear is not entered. The procedure prints no callout: the
// go-around's (PRO-NOR-SOP-90 p.587).
const WS_AHEAD_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "GO AROUND – FLAPS",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.587",
    kind: "reach",
    expect: { event: "callout:GO_AROUND_FLAPS" },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "toga",
    item: "GO-AROUND",
    value: "PERFORM (THR LEVERS TOGA)",
    actor: "PF",
    ref: "PRO-ABN-80 p.409; QRH p.113",
    kind: "reach",
    expect: TOGA,
    goodS: 3,
    fairS: 6,
    points: 30,
  },
  {
    id: "ap",
    item: "AP",
    value: "KEEP ON",
    actor: "PF",
    ref: "PRO-ABN-80 p.409; QRH p.113",
    kind: "keep",
    applies: { var: "ap", op: "==", value: true },
    expect: { var: "apDroppedByPilot", op: "==", value: false },
    points: 10,
  },
  {
    id: "srs",
    item: "SRS ORDERS",
    value: "FOLLOW",
    actor: "PF",
    ref: "PRO-ABN-80 p.409; QRH p.113",
    kind: "measure",
    points: 20,
  },
  {
    id: "avoid",
    item: "WINDSHEAR",
    value: "NOT ENTERED",
    actor: "PF",
    ref: "PRO-ABN-80 p.408; FCTM SI-010 p.312",
    kind: "measure",
    points: 25,
  },
];

export const DRILLS: Record<FailureId, Drill> = {
  WINDSHEAR: {
    id: "WINDSHEAR",
    title: "WINDSHEAR",
    situation: "A dry microburst on short final: the FAC's warning, no radar alert",
    ref: "FCOM PRO-ABN-80 p.407 · QRH 80.11A",
    start: { distNm: 3.5, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 2,
    callout: "WINDSHEAR_TOGA",
    distractors: ["PULL_UP_TOGA", "GO_AROUND_FLAPS"],
    items: WINDSHEAR_ITEMS,
  },
  WS_AHEAD: {
    id: "WS_AHEAD",
    title: "WINDSHEAR AHEAD",
    situation: "The weather radar sees a microburst ahead on the final",
    ref: "FCOM PRO-ABN-80 p.408-409 · QRH 80.12A",
    start: { distNm: 6, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 2,
    callout: "GO_AROUND_FLAPS",
    distractors: ["WINDSHEAR_TOGA", "PULL_UP_TOGA"],
    items: WS_AHEAD_ITEMS,
  },
};

// The plan for a drill.
export function drillPlan(id: FailureId, ils: RunwayILS = defaultILS): FailurePlan {
  const d = DRILLS[id];
  return { id, seed: 0, microburst: microburstOnFinal(ils, d.coreNm), predictive: id === "WS_AHEAD" };
}

// ---- The surprise ----

// A small seeded generator (mulberry32), so a surprise is the same for a
// seed in the game and in a test.
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The share of surprise approaches with no failure at all.
export const SURPRISE_NONE = 0.25;
// The microburst's core from the threshold: drawn in this range, at least
// this far inside the start for the reactive drill, and this far for the
// predictive one (its alert comes 1.5 NM before the shear's edge).
const CORE_NM: [number, number] = [1.7, 2.4];
const REACTIVE_LEAD_NM = 1.2;
const PREDICTIVE_LEAD_NM = 2.6;

// What a surprise approach holds: a failure that suits the start (its
// distance out), at a place drawn from the seed, or nothing.
export function surprisePlan(start: GameStart, seed: number, ils: RunwayILS = defaultILS): FailurePlan | null {
  const r = rng(seed);
  if (r() < SURPRISE_NONE) return null;
  const coreNm = CORE_NM[0] + r() * (CORE_NM[1] - CORE_NM[0]);
  const fits: FailureId[] = [];
  if (start.distNm >= coreNm + PREDICTIVE_LEAD_NM) fits.push("WS_AHEAD");
  if (start.distNm >= coreNm + REACTIVE_LEAD_NM) fits.push("WINDSHEAR");
  if (fits.length === 0) return null;
  const id = fits[Math.floor(r() * fits.length)];
  return { id, seed, microburst: microburstOnFinal(ils, coreNm), predictive: id === "WS_AHEAD" };
}
