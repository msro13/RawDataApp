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
import { LANDING_GAME, LANDING_START_RA_FT } from "../game/landing";
import type { BrakePlan } from "./brakes";
import { EGPWS_START, egpwsHill } from "./terrain";
import { STALL_START } from "./stall";
import { airDataPlanOf, type Side, SPEED_START } from "./airdata";
import type { ItemSpec } from "./check";
import { GPWS_CAUTION_OF, isGpwsCautionId, type CalloutId, type FailureId, type FailurePlan, type TrafficPlan } from "./types";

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
  // user, for the TCAS drill).
  coupled?: boolean;
  // The drill starts as the Challenge does: at 340 ft on the glideslope,
  // stable, the A/THR active (sim/game/landing.ts).
  challengeStart?: boolean;
  // The drill starts on radar vectors in cloud, AP1 in HDG and V/S, the
  // speedbrakes out (EGPWS, sim/failures/terrain.ts).
  vectorsStart?: boolean;
  // The drill starts slow at idle in alternate law, the AP, the FDs and
  // the A/THR off (STALL RECOVERY, sim/failures/stall.ts).
  stallStart?: boolean;
  // The drill starts on radar vectors in cloud, descending in V/S on AP1
  // with the A/THR in SPEED, CONF 1, the speedbrakes out (UNRELIABLE
  // SPEED, sim/failures/airdata.ts).
  speedStart?: boolean;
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

// LOSS OF BRAKING (PRO-ABN-32 p.255; QRH p.65; FCTM AO-032 p.270-271), in
// the QRH's order, which counts (the user's choice of 8 Dec 2026): each
// item done before the one above it is out of order. The PF's callout, REV
// MAX, the pedals released before the PM selects A/SKID & N/W STRG OFF (the
// same force brakes harder in alternate), the pedals pressed with care, at
// most 1,000 PSI, and, if still no braking, the parking brake in short
// successive applications. Then the stop: the tyres, the time and the
// runway left (sim/failures/brakes.ts). The points and the bands are the
// game's estimates.
const LOSS_OF_BRAKING_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "LOSS OF BRAKING",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583; FCTM AO-032 p.271",
    kind: "reach",
    expect: { event: "callout:LOSS_OF_BRAKING" },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "rev",
    item: "REV",
    value: "MAX",
    actor: "PF",
    ref: "PRO-ABN-32 p.255; QRH p.65",
    kind: "measure",
    goodS: 3,
    fairS: 6,
    points: 15,
  },
  {
    id: "release",
    item: "BRAKE PEDALS",
    value: "RELEASE",
    actor: "PF",
    ref: "PRO-ABN-32 p.255; QRH p.65; FCTM AO-032 p.271",
    kind: "measure",
    points: 10,
  },
  {
    id: "askid",
    item: "A/SKID & N/W STRG",
    value: "OFF",
    actor: "PM",
    ref: "PRO-ABN-32 p.255; QRH p.65; FCTM AO-032 p.271",
    kind: "measure",
    goodS: 5,
    fairS: 10,
    points: 20,
  },
  {
    id: "press",
    item: "BRAKE PEDALS",
    value: "PRESS",
    actor: "PF",
    ref: "PRO-ABN-32 p.255; QRH p.65",
    kind: "measure",
    goodS: 3,
    fairS: 6,
    points: 10,
  },
  {
    id: "maxPsi",
    item: "MAX BRK PR",
    value: "1000 PSI",
    actor: "PF",
    ref: "PRO-ABN-32 p.255; QRH p.65; FCTM AO-032 p.271",
    kind: "measure",
    points: 20,
  },
  {
    id: "park",
    item: "PARKING BRAKE",
    value: "SHORT AND SUCCESSIVE APPLICATIONS",
    actor: "PF",
    ref: "PRO-ABN-32 p.255; QRH p.65",
    kind: "measure",
    points: 15,
  },
];

// EGPWS ALERTS, the warning TERRAIN AHEAD, PULL UP (PRO-ABN-34 p.278;
// QRH p.78): rows 2-6 at once, from memory, in cloud without diagnosis;
// the callout PULL UP TOGA (PRO-NOR-SOP-90 p.583); the full back stick held
// until the warning stops (FCTM OP-020 p.44). Only the escape (the user's
// choice of 8 Dec 2026): the debrief comes once the path is safe, before
// the pitch is lowered and the aircraft cleaned up. The times and points
// are the game's estimates.
const EGPWS_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "PULL UP TOGA",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583",
    kind: "reach",
    expect: { event: "callout:PULL_UP_TOGA" },
    goodS: 3,
    fairS: 6,
    points: 10,
  },
  {
    id: "ap",
    item: "AP",
    value: "OFF",
    actor: "PF",
    ref: "PRO-ABN-34 p.278; QRH p.78",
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
    ref: "PRO-ABN-34 p.278; QRH p.78; FCTM OP-020 p.44",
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
    ref: "PRO-ABN-34 p.278; QRH p.78",
    kind: "measure",
    points: 10,
  },
  {
    id: "toga",
    item: "THRUST LEVERS",
    value: "TOGA",
    actor: "PF",
    ref: "PRO-ABN-34 p.278; QRH p.78",
    kind: "reach",
    expect: { var: "toga", op: "==", value: true },
    goodS: 2,
    fairS: 4,
    points: 20,
  },
  {
    id: "speedbrakes",
    item: "SPEED BRAKES lever",
    value: "CHECK RETRACTED",
    actor: "PF",
    ref: "PRO-ABN-34 p.278; QRH p.78",
    kind: "reach",
    applies: { var: "speedbrakeLever", op: ">", value: 0.05 },
    expect: { var: "speedbrakeLever", op: "<=", value: 0.05 },
    goodS: 3,
    fairS: 6,
    points: 10,
  },
  {
    id: "bank",
    item: "BANK",
    value: "WINGS LEVEL",
    actor: "PF",
    ref: "PRO-ABN-34 p.278; QRH p.78",
    kind: "measure",
    points: 5,
  },
];

const GPWS_REF = "PRO-ABN-34 p.278; QRH p.78";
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
    ref: GPWS_REF,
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
    ref: GPWS_REF,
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
    ref: GPWS_REF,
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

// STALL RECOVERY (PRO-ABN-10 p.54; QRH p.109; FCTM AO-020 p.246), all of
// it from memory: the PF's callout, then the items in the QRH's order.
// The thrust, the flight path and FLAP 1 are judged on what the run
// measured (assess.ts): the thrust only once out of the stall and not
// straight to TOGA, the path without a second stall, FLAP 1 once out
// (clean, below FL200).
const STALL_REF = "PRO-ABN-10 p.54; QRH p.109";
const STALL_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "STALL, I HAVE CONTROL",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583",
    kind: "reach",
    expect: { event: "callout:STALL_I_HAVE_CONTROL" },
    goodS: 3,
    fairS: 6,
    points: 10,
  },
  {
    id: "nose",
    item: "NOSE DOWN PITCH CONTROL",
    value: "APPLY",
    actor: "PF",
    ref: `${STALL_REF}; FCTM AO-020 p.246`,
    kind: "reach",
    expect: { var: "stickY", op: "<=", value: -0.3 },
    goodS: 2,
    fairS: 4,
    points: 20,
  },
  {
    id: "bank",
    item: "BANK",
    value: "WINGS LEVEL",
    actor: "PF",
    ref: STALL_REF,
    kind: "reach",
    applies: { var: "bankDeg", op: ">", value: 5 },
    expect: { var: "bankDeg", op: "<=", value: 5 },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "thrust",
    item: "THRUST",
    value: "INCREASE SMOOTHLY AS NEEDED",
    actor: "PF",
    ref: `${STALL_REF}; FCTM AO-020 p.246`,
    kind: "measure",
    points: 15,
  },
  {
    id: "speedbrakes",
    item: "SPEEDBRAKES",
    value: "CHECK RETRACTED",
    actor: "PF",
    ref: STALL_REF,
    kind: "reach",
    applies: { var: "speedbrakeLever", op: ">", value: 0.05 },
    expect: { var: "speedbrakeLever", op: "<=", value: 0.05 },
    goodS: 4,
    fairS: 8,
    points: 10,
  },
  {
    id: "path",
    item: "FLIGHT PATH",
    value: "RECOVER SMOOTHLY",
    actor: "PF",
    ref: STALL_REF,
    kind: "measure",
    points: 15,
  },
  {
    id: "flap1",
    item: "FLAP 1",
    value: "SELECT",
    actor: "PF",
    ref: STALL_REF,
    kind: "measure",
    points: 5,
  },
];

// UNRELIABLE SPEED INDICATION (PRO-ABN-34 p.304; QRH p.71; FCTM AO-034
// p.276-279): the memory items in the QRH's order, from the PF's callout
// to the level off for troubleshooting (the user's choice of 8 Dec 2026:
// the debrief comes once level, before the troubleshooting), and the
// technical recommendation to respect the stall warning (PRO-ABN-34 p.306;
// QRH p.72). AP/FD OFF is both FDs off too (the AP is already off: the
// ADRs' disagreement disconnected it); A/THR OFF, the thrust out of THR LK
// with the levers; the memory pitch and thrust, the level off and the
// stall warning are judged on what the run measured (assess.ts). The times
// and points are the game's estimates.
const SPEED_REF = "PRO-ABN-34 p.304; QRH p.71";
const UNRELIABLE_SPEED_ITEMS: ItemSpec[] = [
  {
    id: "callout",
    item: "Callout",
    value: "UNRELIABLE SPEED",
    actor: "PF",
    ref: "PRO-NOR-SOP-90 p.583",
    kind: "reach",
    expect: { event: "callout:UNRELIABLE_SPEED" },
    goodS: 5,
    fairS: 10,
    points: 10,
  },
  {
    id: "apfd",
    item: "AP/FD",
    value: "OFF",
    actor: "PF",
    ref: `${SPEED_REF}; FCTM AO-034 p.278`,
    kind: "reach",
    expect: {
      all: [
        { var: "ap", op: "==", value: false },
        { var: "fd", op: "==", value: false },
      ],
    },
    goodS: 8,
    fairS: 15,
    points: 15,
  },
  {
    id: "athr",
    item: "A/THR",
    value: "OFF",
    actor: "PF",
    ref: SPEED_REF,
    kind: "reach",
    expect: {
      all: [
        { var: "athr", op: "==", value: "OFF" },
        { var: "thrLocked", op: "==", value: false },
      ],
    },
    goodS: 8,
    fairS: 15,
    points: 10,
  },
  {
    id: "pitchThrust",
    item: "PITCH/THRUST",
    value: "10°/CLB",
    actor: "PF",
    ref: SPEED_REF,
    kind: "measure",
    points: 25,
  },
  {
    id: "flaps",
    item: "FLAPS",
    value: "MAINTAIN CURRENT CONF",
    actor: "PF",
    ref: SPEED_REF,
    kind: "keep",
    expect: { var: "flapsSame", op: "==", value: true },
    points: 10,
  },
  {
    id: "speedbrakes",
    item: "SPEEDBRAKES",
    value: "CHECK RETRACTED",
    actor: "PF",
    ref: SPEED_REF,
    kind: "reach",
    applies: { var: "speedbrakeLever", op: ">", value: 0.05 },
    expect: { var: "speedbrakeLever", op: "<=", value: 0.05 },
    goodS: 12,
    fairS: 20,
    points: 10,
  },
  {
    id: "gear",
    item: "L/G",
    value: "UP",
    actor: "PF",
    ref: SPEED_REF,
    kind: "reach",
    applies: { var: "gearDown", op: "==", value: true },
    expect: { var: "gearDown", op: "==", value: false },
    goodS: 12,
    fairS: 20,
    points: 5,
  },
  {
    id: "level",
    item: "LEVEL OFF FOR TROUBLESHOOTING",
    value: "AT OR ABOVE MSA",
    actor: "PF",
    ref: `${SPEED_REF}; FCTM AO-034 p.278`,
    kind: "measure",
    points: 10,
  },
  {
    id: "stall",
    item: "STALL WARNING",
    value: "RESPECT",
    actor: "PF",
    ref: "PRO-ABN-34 p.306; QRH p.72; FCTM AO-034 p.278",
    kind: "measure",
    points: 10,
  },
];

// The share of LOSS OF BRAKING runs whose alternate braking works once
// A/SKID & N/W STRG is off (the others need the parking brake).
export const ALTERNATE_WORKS = 0.7;
export const brakePlanOf = (r: () => number, alternate?: boolean): BrakePlan => ({
  alternate: alternate ?? r() < ALTERNATE_WORKS,
});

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
  EGPWS: {
    id: "EGPWS",
    title: "EGPWS: TERRAIN AHEAD, PULL UP",
    situation: "Radar vectors in cloud, descending to a wrong altitude: a hill ahead",
    ref: "FCOM PRO-ABN-34 p.278 · QRH 34.05A",
    start: EGPWS_START,
    ceilingFt: 400,
    coreNm: 0,
    vectorsStart: true,
    callout: "PULL_UP_TOGA",
    distractors: ["WINDSHEAR_TOGA", "GO_AROUND_FLAPS"],
    items: EGPWS_ITEMS,
  },
  STALL: {
    id: "STALL",
    title: "STALL RECOVERY",
    situation: "Alternate law on vectors in cloud, the thrust left at idle in a turn: the speed decays",
    ref: "FCOM PRO-ABN-10 p.54 · QRH 80.08A",
    start: STALL_START,
    ceilingFt: 400,
    coreNm: 0,
    stallStart: true,
    callout: "STALL_I_HAVE_CONTROL",
    distractors: ["STALL_TOGA_15", "PULL_UP_TOGA"],
    items: STALL_ITEMS,
  },
  UNRELIABLE_SPEED: {
    id: "UNRELIABLE_SPEED",
    title: "UNRELIABLE SPEED INDICATION",
    situation: "Descending on vectors in cloud, the pitot probes ice up: the speeds disagree",
    ref: "FCOM PRO-ABN-34 p.304 · QRH 34.01A",
    start: SPEED_START,
    ceilingFt: 400,
    coreNm: 0,
    speedStart: true,
    callout: "UNRELIABLE_SPEED",
    distractors: ["STALL_I_HAVE_CONTROL", "WINDSHEAR_TOGA"],
    items: UNRELIABLE_SPEED_ITEMS,
  },
  LOSS_OF_BRAKING: {
    id: "LOSS_OF_BRAKING",
    title: "LOSS OF BRAKING",
    situation: `From ${LANDING_START_RA_FT} ft, stable: after the touchdown the brakes do nothing`,
    ref: "FCOM PRO-ABN-32 p.255 · QRH 32.01A",
    start: LANDING_GAME,
    ceilingFt: null,
    coreNm: 0,
    challengeStart: true,
    callout: "LOSS_OF_BRAKING",
    distractors: ["NO_DECEL", "GO_AROUND_FLAPS"],
    items: LOSS_OF_BRAKING_ITEMS,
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
// the user).
export const TERRAIN_ROWS = ["EGPWS", "GPWS_CAUTION"] as const;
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
  o: { seed?: number; escalates?: boolean; alternate?: boolean; pfSide?: Side } = {},
  ils: RunwayILS = GAME_ILS
): FailurePlan {
  const d = DRILLS[id];
  const seed = o.seed ?? 0;
  if (id === "LOSS_OF_BRAKING") return brakingPlan(seed, brakePlanOf(rng(seed), o.alternate));
  if (id === "STALL") {
    return { id, seed, microburst: null, predictive: false, escalates: true, traffic: null, altLaw: true };
  }
  if (id === "UNRELIABLE_SPEED") {
    return { id, seed, microburst: null, predictive: false, escalates: true, traffic: null, airData: airDataPlanOf(rng(seed), o.pfSide) };
  }
  if (id === "EGPWS") {
    return { id, seed, microburst: null, predictive: false, escalates: true, traffic: null, hill: egpwsHill() };
  }
  if (isGpwsCautionId(id)) {
    return { id, seed, microburst: null, predictive: false, escalates: true, traffic: null, gpws: GPWS_CAUTION_OF[id] };
  }
  if (id === "TCAS_RA") return { id, seed, microburst: null, predictive: false, escalates: true, traffic: trafficPlanOf(rng(seed)) };
  const escalates = id !== "WS_AHEAD" || (o.escalates ?? (o.seed === undefined || rng(seed)() < WS_AHEAD_ESCALATES));
  return planOf(id, seed, d.coreNm, escalates, ils);
}

const brakingPlan = (seed: number, brakes: BrakePlan): FailurePlan => ({
  id: "LOSS_OF_BRAKING",
  seed,
  microburst: null,
  predictive: false,
  escalates: true,
  traffic: null,
  brakes,
});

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
  // LOSS OF BRAKING comes on any landing.
  fits.push("LOSS_OF_BRAKING");
  const id = fits[Math.floor(r() * fits.length)];
  if (id === "LOSS_OF_BRAKING") return brakingPlan(seed, brakePlanOf(r));
  if (id === "TCAS_RA") return { id, seed, microburst: null, predictive: false, escalates: true, traffic: trafficPlanOf(r) };
  const escalates = id !== "WS_AHEAD" || r() < WS_AHEAD_ESCALATES;
  return planOf(id, seed, coreNm, escalates, ils);
}
