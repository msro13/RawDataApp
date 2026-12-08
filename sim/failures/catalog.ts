// The failures the game can give: their memory items (steps, actors and
// refs from docs/extracts/abnormal/memory-items.md, the FCOM PRO-ABN and
// QRH pages), the callout chip, the drill's start (Home's Memory items) and
// where a surprise puts them on the chosen approach (the setup screen).
// The times and points are the game's estimates.
import { gameStartPlan, type GameStart } from "../headless/scenarios";
import { type RunwayILS } from "../world/ils";
import { GAME_ILS } from "../world/runways";
import { MICROBURST_LAMBDA, MICROBURST_LAMBDA_LIGHT, microburstOnFinal } from "../world/microburst";
import { CALM } from "../world/wind";
import type { AthrState } from "../autoflight/types";
import type { ItemSpec } from "./check";
import { GPWS_CAUTION_OF, isGpwsCautionId, type CalloutId, type FailureId, type FailurePlan, type Ridge, type TrafficPlan } from "./types";

export type Drill = {
  id: FailureId;
  title: string; // the QRH's procedure title
  situation: string; // one line for the drill list
  ref: string;
  start: GameStart;
  ceilingFt: number | null; // the cloud base the windshield shows; null: none
  coreNm: number; // the microburst's core, from the threshold (the windshear drills)
  // The drill starts coupled on the ILS: AP1, both FDs, the A/THR active
  // with the levers in CL, LOC and G/S engaged (decided 18 Nov 2026, the
  // user, for the TCAS drill; the unreliable-speed drill it was also meant
  // for is not built).
  coupled?: boolean;
  callout: CalloutId; // the one to tap
  distractors: [CalloutId, CalloutId];
  // No callout chips: the procedure prints no callout for the alert (the
  // GPWS cautions SINK RATE and GLIDE SLOPE: correct the flight path).
  noChips?: boolean;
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

// W/S AHEAD red on landing (PRO-ABN-80 p.409; QRH p.113): "GO AROUND ....
// PERFORM", AP kept on, the SRS followed (full back stick if required);
// the configuration changes as in any go-around, flaps one step and the
// gear up at positive climb (PRO-NOR-SOP-18-B p.540), provided the shear is
// not entered (decided 19 Nov 2026, the user, from QRH 1.27). The
// procedure prints no callout: the go-around's (PRO-NOR-SOP-90 p.587).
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
    points: 25,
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
    id: "flaps",
    item: "FLAPS",
    value: "RETRACT ONE STEP",
    actor: "PF",
    ref: "PRO-NOR-SOP-18-B p.540; PRO-ABN-80 p.408",
    kind: "measure",
    points: 5,
  },
  {
    id: "gear",
    item: "L/G",
    value: "UP (POSITIVE CLIMB)",
    actor: "PF",
    ref: "PRO-NOR-SOP-18-B p.540; PRO-ABN-80 p.408",
    kind: "measure",
    points: 5,
  },
  {
    id: "avoid",
    item: "WINDSHEAR",
    value: "NOT ENTERED",
    actor: "PF",
    ref: "PRO-ABN-80 p.408; FCTM SI-010 p.312",
    kind: "measure",
    points: 20,
  },
];

// W/S AHEAD amber on the approach (QRH p.114, rows 15-19): the precautions,
// judged as they stand at the gate: the red warning if it comes, else
// 500 ft RA (decided 19 Nov 2026, the user: all four). Points: in a run
// that turns red, and in one that stays a caution, where they are the
// drill. Delaying the landing or diverting, and the most favourable
// runway, cannot be flown here: the debrief shows them.
export type PrecautionId = "flaps3" | "athr" | "fds" | "ap";
export type Precaution = { id: PrecautionId; item: string; value: string; ref: string; points: number; pointsCaution: number };
export const WS_AHEAD_PRECAUTIONS: readonly Precaution[] = [
  { id: "flaps3", item: "FLAPS", value: "3", ref: "QRH p.114", points: 3, pointsCaution: 15 },
  { id: "athr", item: "SPEED", value: "MANAGED (A/THR)", ref: "QRH p.114", points: 3, pointsCaution: 15 },
  { id: "fds", item: "FDs", value: "BOTH ON", ref: "QRH p.114", points: 2, pointsCaution: 10 },
  { id: "ap", item: "AP", value: "ENGAGE", ref: "QRH p.114", points: 2, pointsCaution: 10 },
];
export const WS_AHEAD_NOT_FLOWN: readonly { item: string; value: string; ref: string }[] = [
  { item: "LANDING", value: "DELAY OR DIVERT (CONSIDER)", ref: "QRH p.114" },
  { item: "RUNWAY", value: "MOST FAVOURABLE", ref: "QRH p.114" },
];
export const PRECAUTION_GATE_FT = 500;

// The cockpit at the gate, and the precautions it shows done: CONF 3, the
// A/THR active with the levers in the CL detent (the managed speed: below
// it the A/THR is limited, above it armed), both FDs, the AP.
export type PrecautionGate = {
  flapsLever: number;
  athr: AthrState;
  leversInCl: boolean;
  fdsOn: number; // 0, 1 or 2
  ap: boolean;
};
export const precautionsDone = (g: PrecautionGate): Record<PrecautionId, boolean> => ({
  flaps3: g.flapsLever === 3,
  athr: g.athr === "ACTIVE" && g.leversInCl,
  fds: g.fdsOn === 2,
  ap: g.ap,
});
// What a precaution not done was instead, for the debrief.
export function precautionMiss(id: PrecautionId, g: PrecautionGate): string {
  switch (id) {
    case "flaps3":
      return `FLAPS ${g.flapsLever >= 4 ? "FULL" : g.flapsLever}`;
    case "athr":
      return g.athr === "OFF" ? "A/THR off" : g.athr === "ARMED" ? "A/THR armed, levers above CL" : "levers below CL";
    case "fds":
      return g.fdsOn === 0 ? "FDs off" : "one FD off";
    case "ap":
      return "AP off";
  }
}
// The share of W/S AHEAD runs whose caution turns into a warning (decided
// 19 Nov 2026, the user: mixed); the others stay amber over a light shear.
export const WS_AHEAD_ESCALATES = 0.6;


// TCAS WARNINGS (PRO-ABN-34 p.302; QRH p.80; the actors and times from the
// FCTM SI-060 p.332-333): the TA's callout and no manoeuvre on it alone;
// at the RA, AP OFF, both FDs OFF (the PM, at the PF's request), the
// pitch to the VSI's green within 5 s, kept out of the red without excess,
// a go-around for a CLIMB RA on final, ATC told. Then the separation the
// TCAS asked for (ALIM, sim/world/traffic.ts). The points and the bands are
// the game's estimates.
const TCAS_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "TCAS, I HAVE CONTROL",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583; FCTM SI-060 p.332",
    kind: "reach",
    expect: { event: "callout:TCAS_I_HAVE_CONTROL" },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "taNoManoeuvre",
    item: "TA",
    value: "NO MANOEUVRE ON IT ALONE",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80",
    kind: "measure",
    points: 5,
  },
  {
    id: "apOff",
    item: "AP (if engaged)",
    value: "OFF",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80",
    kind: "measure",
    goodS: 3,
    fairS: 6,
    points: 15,
  },
  {
    id: "fdsOff",
    item: "BOTH FDs",
    value: "OFF",
    actor: "PM",
    ref: "PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333",
    kind: "measure",
    goodS: 5,
    fairS: 10,
    points: 10,
  },
  {
    id: "green",
    item: "PITCH",
    value: "V/S TO THE GREEN SECTOR",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.332",
    kind: "measure",
    goodS: 5,
    fairS: 8,
    points: 25,
  },
  {
    id: "red",
    item: "V/S",
    value: "OUT OF THE RED, NOT EXCESSIVE",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80",
    kind: "measure",
    points: 10,
  },
  {
    id: "warnings",
    item: "STALL, GPWS, WINDSHEAR WARNINGS",
    value: "RESPECT",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80",
    kind: "measure",
  },
  {
    id: "atc",
    item: "ATC",
    value: "NOTIFY",
    actor: "PM",
    ref: "PRO-ABN-34 p.302; QRH p.80",
    kind: "info",
  },
  {
    id: "goAround",
    item: "GO AROUND (CLIMB RA ON FINAL)",
    value: "PERFORM",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333",
    kind: "measure",
    goodS: 10,
    fairS: 20,
    points: 10,
  },
  {
    id: "resume",
    item: "CLEAR OF CONFLICT",
    value: "RESUME NORMAL NAVIGATION",
    actor: "PF",
    ref: "PRO-ABN-34 p.302; QRH p.80",
    kind: "info",
  },
];

// The TCAS drill's intruder: where it meets the final, from the threshold
// (NM; at the glideslope's 1,350 to 1,600 ft, above the 900 ft where RAs
// stop), its crossing angle, speed and vertical speed (a light aircraft
// crossing the final, not talking to ATC). Estimates.
const TCAS_CPA_NM: [number, number] = [4.3, 5.0];
const TCAS_CROSS_DEG: [number, number] = [60, 120];
const TCAS_SPEED_KT: [number, number] = [100, 130];
const TCAS_VS_FPM: readonly number[] = [0, 0, 300, -300];
// It flies a little below the aircraft's path: carrying on meets it, the
// RA flown promptly keeps the TCAS's 300 ft from it.
const TCAS_BELOW_FT: [number, number] = [30, 70];
// A surprise TCAS needs the aircraft to join the final this far beyond the
// meeting point (sim/failures/tcas.ts puts the intruder on its line about a
// minute ahead).
const TCAS_LEAD_NM = 2.2;

export function trafficPlanOf(r: () => number): TrafficPlan {
  const between = ([lo, hi]: [number, number]) => lo + r() * (hi - lo);
  return {
    cpaNm: between(TCAS_CPA_NM),
    side: r() < 0.5 ? "L" : "R",
    crossDeg: between(TCAS_CROSS_DEG),
    speedKt: between(TCAS_SPEED_KT),
    vsFpm: TCAS_VS_FPM[Math.floor(r() * TCAS_VS_FPM.length)],
    belowFt: between(TCAS_BELOW_FT),
  };
}

// ---- The terrain drills (decided 8 Dec 2026, the user) ----

// EGPWS ALERTS, "PULL UP" / "TERRAIN AHEAD PULL UP" (PRO-ABN-34 p.278; QRH
// p.78; docs/extracts/abnormal/memory-items.md): at night or in IMC at once,
// simultaneously AP OFF, full back stick held, TOGA, the speedbrake lever
// checked retracted, wings level; when the flight path is safe and the
// warning stops, the pitch decreased to accelerate, then the clean-up above
// VLS with a positive V/S. The callout "PULL UP TOGA" (PRO-NOR-SOP-90
// p.583). The FCTM's technique (OP-020 p.44): TOGA, full aft stick, wings
// level at first, for the most lift, thrust and least drag. The points and
// the bands are the game's estimates.
const EGPWS_REF = "PRO-ABN-34 p.278; QRH p.78";
const EGPWS_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "PULL UP TOGA",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583",
    kind: "reach",
    expect: { event: "callout:PULL_UP_TOGA" },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "ap",
    item: "AP",
    value: "OFF",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "reach",
    applies: { var: "ap", op: "==", value: true },
    expect: { var: "ap", op: "==", value: false },
    goodS: 2,
    fairS: 4,
    points: 15,
  },
  {
    id: "pitch",
    item: "PITCH",
    value: "PULL UP (FULL BACKSTICK)",
    actor: "PF",
    ref: `${EGPWS_REF}; FCTM OP-020 p.44`,
    kind: "reach",
    expect: { var: "stickY", op: ">=", value: 0.9 },
    goodS: 2,
    fairS: 4,
    points: 20,
  },
  {
    id: "hold",
    item: "FULL BACKSTICK",
    value: "MAINTAIN",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "measure",
    points: 10,
  },
  {
    id: "toga",
    item: "THRUST LEVERS",
    value: "TOGA",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "reach",
    expect: TOGA,
    goodS: 2,
    fairS: 4,
    points: 25,
  },
  {
    id: "speedbrake",
    item: "SPEED BRAKES lever",
    value: "CHECK RETRACTED",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "reach",
    applies: { var: "speedbrakeOut", op: "==", value: true },
    expect: { var: "speedbrakeOut", op: "==", value: false },
    goodS: 3,
    fairS: 6,
    points: 10,
  },
  {
    id: "bank",
    item: "BANK",
    value: "WINGS LEVEL or ADJUST",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "measure",
    points: 10,
  },
  {
    id: "decrease",
    item: "PITCH ATTITUDE (safe, warning stopped)",
    value: "DECREASE, ACCELERATE",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "info",
  },
  {
    id: "cleanUp",
    item: "AIRCRAFT (above VLS, V/S positive)",
    value: "CLEAN UP AS REQUIRED",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "info",
  },
];

// "TERRAIN AHEAD" (the caution, PRO-ABN-34 p.278; QRH p.78): adjust the
// flight path, stop the descent, climb and/or turn as necessary. Scored on
// its own when the warning never comes (the caution heeded).
export const TERRAIN_CAUTION_REF = EGPWS_REF;

// The EGPWS drill's ridge: its crest 9.6 NM out on the final at 1,700 ft,
// across the course (estimates, so that the aircraft's descent in V/S
// toward its wrong altitude meets it: the caution some 15 s after the
// start, the warning 30 s later).
export const TERRAIN_RIDGE: Ridge = { crestNm: 9.6, crestFt: 1700, sigmaNm: 0.7, halfWidthNm: 3 };
// The descent it starts in: V/S 1,500 fpm down to 1,000 ft set on the FCU
// (a wrong clearance read back), the speedbrakes half out.
export const TERRAIN_VS_FPM = -1500;
export const TERRAIN_FCU_ALT_FT = 1000;
export const TERRAIN_SPEEDBRAKE = 0.5;

// The GPWS cautions (PRO-ABN-34 p.278-279; QRH p.78): SINK RATE, adjust the
// pitch attitude and thrust to silence it; GLIDE SLOPE, establish the
// aircraft on the glideslope (G/S MODE off only when flying under it on
// purpose: a non-precision approach); TOO LOW GEAR, a go-around.
const SINK_RATE_ITEMS: ItemSpec[] = [
  {
    id: "silence",
    item: '"SINK RATE"',
    value: "ADJUST PITCH ATTITUDE AND THRUST TO SILENCE THE ALERT",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "measure",
    goodS: 3,
    fairS: 6,
    points: 50,
  },
  {
    id: "noPullUp",
    item: '"PULL UP"',
    value: "NOT REACHED",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "measure",
    points: 30,
  },
  {
    id: "stable",
    item: "APPROACH",
    value: "STABILISED BY 500 FT, ELSE GO AROUND",
    actor: "PF",
    ref: "FCTM NO-120; PRO-NOR-SOP-18",
    kind: "measure",
    points: 20,
  },
];
const GLIDE_SLOPE_ITEMS: ItemSpec[] = [
  {
    id: "silence",
    item: '"GLIDE SLOPE"',
    value: "ESTABLISH THE AIRCRAFT ON THE GLIDESLOPE",
    actor: "PF",
    ref: "PRO-ABN-34 p.279; QRH p.78",
    kind: "measure",
    goodS: 4,
    fairS: 8,
    points: 50,
  },
  {
    id: "onBeam",
    item: "GLIDESLOPE",
    value: "BACK WITHIN 1 DOT (or GO AROUND)",
    actor: "PF",
    ref: "PRO-ABN-34 p.279; QRH p.78",
    kind: "measure",
    goodS: 15,
    fairS: 30,
    points: 30,
  },
  {
    id: "gsMode",
    item: "G/S MODE pb",
    value: "OFF ONLY IF BELOW THE GLIDESLOPE ON PURPOSE (NPA)",
    actor: "PF",
    ref: "PRO-ABN-34 p.279; QRH p.78",
    kind: "info",
  },
  {
    id: "stable",
    item: "APPROACH",
    value: "STABILISED BY 500 FT, ELSE GO AROUND",
    actor: "PF",
    ref: "FCTM NO-120; PRO-NOR-SOP-18",
    kind: "measure",
    points: 20,
  },
];
const TOO_LOW_GEAR_ITEMS: ItemSpec[] = [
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
    item: '"TOO LOW GEAR"',
    value: "GO AROUND (THR LEVERS TOGA)",
    actor: "PF",
    ref: EGPWS_REF,
    kind: "reach",
    expect: TOGA,
    goodS: 3,
    fairS: 6,
    points: 50,
  },
  {
    id: "flaps",
    item: "FLAPS",
    value: "RETRACT ONE STEP",
    actor: "PF",
    ref: "PRO-NOR-SOP-18-B p.540",
    kind: "measure",
    points: 10,
  },
  {
    id: "climb",
    item: "GO-AROUND",
    value: "POSITIVE CLIMB",
    actor: "PF",
    ref: "PRO-NOR-SOP-18-B p.540",
    kind: "measure",
    points: 30,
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
    situation: "The weather radar sees a microburst ahead on the final: a caution, sometimes a warning",
    ref: "FCOM PRO-ABN-80 p.408-409 · QRH 80.12A",
    start: { distNm: 6, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 2,
    callout: "GO_AROUND_FLAPS",
    distractors: ["WINDSHEAR_TOGA", "PULL_UP_TOGA"],
    items: WS_AHEAD_ITEMS,
  },
  TCAS_RA: {
    id: "TCAS_RA",
    title: "TCAS WARNINGS",
    situation: "Coupled on the ILS, traffic crosses the final at your height: a TA, then a CLIMB RA",
    ref: "FCOM PRO-ABN-34 p.302 · QRH 34.07A",
    start: { distNm: 7.5, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 0,
    coupled: true,
    callout: "TCAS_I_HAVE_CONTROL",
    distractors: ["GO_AROUND_FLAPS", "PULL_UP_TOGA"],
    items: TCAS_ITEMS,
  },
  EGPWS_TERRAIN: {
    id: "EGPWS_TERRAIN",
    title: "EGPWS: TERRAIN AHEAD PULL UP",
    situation: "In cloud, descending early in V/S toward high ground ahead of the final",
    ref: "FCOM PRO-ABN-34 p.278 · QRH 34.05A",
    start: { distNm: 15, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: 200,
    coreNm: 0,
    coupled: true,
    callout: "PULL_UP_TOGA",
    distractors: ["WINDSHEAR_TOGA", "GO_AROUND_FLAPS"],
    items: EGPWS_ITEMS,
  },
  GPWS_SINK_RATE: {
    id: "GPWS_SINK_RATE",
    title: "GPWS: SINK RATE",
    situation: "High on the final, diving in V/S to catch the glideslope from above",
    ref: "FCOM PRO-ABN-34 p.278 · QRH 34.05A",
    start: { distNm: 3, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 0,
    coupled: true,
    callout: "GO_AROUND_FLAPS",
    distractors: ["PULL_UP_TOGA", "WINDSHEAR_TOGA"],
    noChips: true,
    items: SINK_RATE_ITEMS,
  },
  GPWS_GLIDE_SLOPE: {
    id: "GPWS_GLIDE_SLOPE",
    title: "GPWS: GLIDE SLOPE",
    situation: "APPR not armed, descending in V/S under the glideslope",
    ref: "FCOM PRO-ABN-34 p.279 · QRH 34.05A",
    start: { distNm: 3.6, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 0,
    coupled: true,
    callout: "GO_AROUND_FLAPS",
    distractors: ["PULL_UP_TOGA", "WINDSHEAR_TOGA"],
    noChips: true,
    items: GLIDE_SLOPE_ITEMS,
  },
  GPWS_TOO_LOW_GEAR: {
    id: "GPWS_TOO_LOW_GEAR",
    title: "GPWS: TOO LOW GEAR",
    situation: "Coupled on short final, the gear forgotten up",
    ref: "FCOM PRO-ABN-34 p.278 · QRH 34.05A",
    start: { distNm: 1.75, angleDeg: 0, side: "R", wind: CALM },
    ceilingFt: null,
    coreNm: 0,
    coupled: true,
    callout: "GO_AROUND_FLAPS",
    distractors: ["PULL_UP_TOGA", "TCAS_I_HAVE_CONTROL"],
    items: TOO_LOW_GEAR_ITEMS,
  },
};

// The terrain drills, one row each on Memory items: the EGPWS warning, and
// the GPWS cautions, one drawn at random each time (decided 8 Dec 2026,
// the user: two drills).
export const TERRAIN_ROWS = ["EGPWS_TERRAIN", "GPWS_CAUTION"] as const;
export const GPWS_CAUTION_ROW = {
  title: "GPWS CAUTIONS",
  situation: "On final: SINK RATE, GLIDE SLOPE or TOO LOW GEAR, one at random",
  ref: "FCOM PRO-ABN-34 p.278-279 · QRH 34.05A",
};

// The plan for a drill. W/S AHEAD draws from the seed whether the caution
// turns into a warning (a severe microburst) or stays one (a light one);
// without a seed, or with `escalates`, it is as given (the tests).
export function drillPlan(
  id: FailureId,
  o: { seed?: number; escalates?: boolean } = {},
  ils: RunwayILS = GAME_ILS
): FailurePlan {
  const d = DRILLS[id];
  const seed = o.seed ?? 0;
  if (id === "TCAS_RA") return { id, seed, microburst: null, predictive: false, escalates: true, traffic: trafficPlanOf(rng(seed)) };
  if (id === "EGPWS_TERRAIN") return { ...NO_FAILURE_AIR, id, seed, ridge: TERRAIN_RIDGE };
  if (isGpwsCautionId(id)) return { ...NO_FAILURE_AIR, id, seed, gpws: GPWS_CAUTION_OF[id] };
  const escalates = id !== "WS_AHEAD" || (o.escalates ?? (o.seed === undefined || rng(seed)() < WS_AHEAD_ESCALATES));
  return planOf(id, seed, d.coreNm, escalates, ils);
}

// A plan with no microburst nor traffic (the terrain drills).
const NO_FAILURE_AIR = { microburst: null, predictive: false, escalates: true, traffic: null } as const;

const planOf = (id: FailureId, seed: number, coreNm: number, escalates: boolean, ils: RunwayILS): FailurePlan => ({
  id,
  seed,
  microburst: microburstOnFinal(ils, coreNm, escalates ? MICROBURST_LAMBDA : MICROBURST_LAMBDA_LIGHT),
  predictive: id === "WS_AHEAD",
  escalates,
  traffic: null,
});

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
export function surprisePlan(start: GameStart, seed: number, ils: RunwayILS = GAME_ILS): FailurePlan | null {
  const r = rng(seed);
  if (r() < SURPRISE_NONE) return null;
  const coreNm = CORE_NM[0] + r() * (CORE_NM[1] - CORE_NM[0]);
  const fits: FailureId[] = [];
  if (start.distNm >= coreNm + PREDICTIVE_LEAD_NM) fits.push("WS_AHEAD");
  if (start.distNm >= coreNm + REACTIVE_LEAD_NM) fits.push("WINDSHEAR");
  // The TCAS's traffic meets the aircraft once it is established: from
  // where it joins the localizer (an intercept joins closer in than its
  // start; until 1 Dec 2026 the start's distance was taken).
  if (gameStartPlan(start).joinNm >= TCAS_CPA_NM[1] + TCAS_LEAD_NM) fits.push("TCAS_RA");
  if (fits.length === 0) return null;
  const id = fits[Math.floor(r() * fits.length)];
  if (id === "TCAS_RA") return { id, seed, microburst: null, predictive: false, escalates: true, traffic: trafficPlanOf(r) };
  const escalates = id !== "WS_AHEAD" || r() < WS_AHEAD_ESCALATES;
  return planOf(id, seed, coreNm, escalates, ils);
}
