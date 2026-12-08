// The memory items as flashcards (decided 8 Dec 2026, the user: review a
// procedure before or after its drill, every step in its order). One card
// per procedure that FCOM PRO-ABN-01 p.37 lists as a memory item, the EGPWS
// one split in two as its drills are (the PULL UP warnings, the cautions).
// The front: what the crew sees and hears, and the callout; the back: the
// items in the QRH's order, under the conditions it prints them in. The
// lines come from the repository's extract,
// docs/extracts/abnormal/memory-items.md (FCOM PRO-ABN, QRH, FCTM pages in
// each card's `ref`); the notes are short reminders, not the manual's text.
// A card links to the drills that fly it (sim/failures/catalog.ts) by their
// ids: an id the catalog does not have yet is left out (`cardDrills`), so a
// drill added later shows on its card by itself.
import { FAILURE_IDS, type FailureId } from "@/sim/failures/types";

// Who does it: the PF unless said (PRO-ABN-01 p.37's split).
export type CardActor = "PF" | "PM" | "CAPT" | "CABIN";

export type CardStep = {
  item: string; // "THR LEVERS"
  action: string; // "TOGA"
  actor?: CardActor; // when not the PF
  note?: string;
};

export type CardBlock = {
  when?: string; // the condition the QRH prints the steps under
  steps: CardStep[];
  // Printed with the procedure but not done from memory (W/S AHEAD amber's
  // precautions): shown, set apart.
  reference?: boolean;
};

export type CardPhase = "Takeoff" | "Approach" | "In flight" | "Any phase" | "Landing roll";
// The card's colour family (components/flashcards: a tint of the HOME palette).
export type CardTone = "terrain" | "caution" | "shear" | "traffic" | "speed" | "stall" | "cabin" | "brakes" | "crew";

export type MemoryCard = {
  id: string;
  title: string; // the QRH's title
  subtitle?: string;
  phase: CardPhase;
  tone: CardTone;
  hear?: string[]; // the aural alerts
  see?: string[]; // what the displays and the aircraft show
  callout?: string; // PRO-NOR-SOP-90 p.583 (FCTM for LOSS OF BRAKING)
  blocks: CardBlock[];
  caution?: string; // a reminder over the items
  afterwards?: string; // what follows the memory items
  ref: string;
  drills: readonly string[]; // the drills' ids (FailureId), present or to come
};

export const MEMORY_CARDS: readonly MemoryCard[] = [
  {
    id: "egpws-warning",
    title: "EGPWS WARNING",
    subtitle: "PULL UP · TERRAIN AHEAD · OBSTACLE AHEAD",
    phase: "Any phase",
    tone: "terrain",
    hear: ["PULL UP", "TERRAIN AHEAD, PULL UP", "OBSTACLE AHEAD, PULL UP"],
    see: ["Red GPWS light on the glareshield", "The terrain ahead on the ND"],
    callout: "PULL UP TOGA",
    caution: "At night or in IMC: act at once, no diagnosis. All five together.",
    blocks: [
      {
        when: "Simultaneously",
        steps: [
          { item: "AP", action: "OFF" },
          { item: "PITCH", action: "PULL UP", note: "Full back stick, and hold it." },
          { item: "THRUST LEVERS", action: "TOGA" },
          { item: "SPEED BRAKES", action: "CHECK RETRACTED" },
          { item: "BANK", action: "WINGS LEVEL OR ADJUST", note: "Best climb near wings level; a turn only if it is the safest way out." },
        ],
      },
      {
        when: "Flight path safe, warning stopped",
        steps: [
          { item: "PITCH ATTITUDE", action: "DECREASE, ACCELERATE" },
          { item: "AIRCRAFT", action: "CLEAN UP AS REQUIRED", note: "Once above VLS and climbing." },
        ],
      },
    ],
    afterwards: "In daylight VMC with the terrain clearly in sight, the alert may be treated as a caution: correct the flight path until it stops.",
    ref: "FCOM PRO-ABN-34 p.278 · QRH 34.05A",
    drills: ["EGPWS", "EGPWS_TERRAIN"],
  },
  {
    id: "egpws-cautions",
    title: "EGPWS CAUTIONS",
    subtitle: "SINK RATE · GLIDE SLOPE · TOO LOW GEAR",
    phase: "Approach",
    tone: "caution",
    hear: ["SINK RATE", "GLIDE SLOPE", "TOO LOW GEAR", "TERRAIN, TERRAIN"],
    see: ["Amber G/S light on the glareshield (GLIDE SLOPE)"],
    blocks: [
      {
        steps: [
          { item: "TERRAIN, TERRAIN · TOO LOW TERRAIN", action: "ADJUST FLIGHT PATH OR GO AROUND" },
          { item: "TERRAIN AHEAD · OBSTACLE AHEAD", action: "STOP DESCENT, CLIMB OR TURN", note: "Adjust the flight path from every instrument and source you have." },
          { item: "SINK RATE · DON'T SINK", action: "PITCH AND THRUST ADJUST", note: "Until the alert stops." },
          { item: "TOO LOW GEAR · TOO LOW FLAPS", action: "GO AROUND" },
          { item: "GLIDE SLOPE", action: "REJOIN THE GLIDESLOPE", note: "Below it on purpose (a non-precision approach): G/S mode off." },
        ],
      },
    ],
    ref: "FCOM PRO-ABN-34 p.278-279 · QRH 34.05A",
    drills: ["GPWS_SINK_RATE", "GPWS_GLIDE_SLOPE", "GPWS_TOO_LOW_GEAR"],
  },
  {
    id: "windshear",
    title: "WINDSHEAR",
    subtitle: "Reactive: the FAC's warning",
    phase: "Takeoff",
    tone: "shear",
    hear: ["WINDSHEAR, WINDSHEAR, WINDSHEAR"],
    see: ["Red WINDSHEAR on the PFD", "Large, sudden speed changes"],
    callout: "WINDSHEAR TOGA",
    blocks: [
      {
        when: "At takeoff, before V1",
        steps: [
          {
            item: "TAKEOFF",
            action: "REJECT",
            actor: "CAPT",
            note: "Only for significant speed changes, with enough runway left to stop.",
          },
        ],
      },
      {
        when: "At takeoff, after V1",
        steps: [
          { item: "THR LEVERS", action: "TOGA" },
          { item: "REACHING VR", action: "ROTATE" },
          { item: "SRS ORDERS", action: "FOLLOW" },
        ],
      },
      {
        when: "Airborne, initial climb or landing",
        steps: [
          { item: "THR LEVERS AT TOGA", action: "SET OR CONFIRM" },
          { item: "AP (if engaged)", action: "KEEP ON" },
          { item: "SRS ORDERS", action: "FOLLOW", note: "Full back stick if needed. No FD bars: 17.5° pitch, more to stop a height loss." },
        ],
      },
      {
        when: "Then",
        steps: [
          { item: "SLATS/FLAPS, GEAR", action: "DO NOT CHANGE UNTIL OUT OF WINDSHEAR" },
          { item: "FLIGHT PATH AND SPEED", action: "CLOSELY MONITOR" },
          { item: "OUT OF WINDSHEAR", action: "RECOVER SMOOTHLY TO NORMAL CLIMB" },
        ],
      },
    ],
    ref: "FCOM PRO-ABN-80 p.407 · QRH 80.11A",
    drills: ["WINDSHEAR"],
  },
  {
    id: "windshear-ahead",
    title: "WINDSHEAR AHEAD",
    subtitle: "Predictive: the weather radar's alert",
    phase: "Approach",
    tone: "shear",
    hear: ["WINDSHEAR AHEAD (takeoff)", "GO AROUND, WINDSHEAR AHEAD (landing)"],
    see: ["W/S AHEAD on the PFD: red, a warning; amber, a caution", "The shear's sector on the ND"],
    callout: "GO AROUND – FLAPS",
    blocks: [
      { when: "Red, before takeoff", steps: [{ item: "TAKEOFF", action: "DELAY, OR MOST FAVOURABLE RUNWAY" }] },
      { when: "Red, during the takeoff run", steps: [{ item: "TAKEOFF", action: "REJECT", actor: "CAPT" }] },
      {
        when: "Red, airborne",
        steps: [
          { item: "THR LEVERS", action: "TOGA" },
          { item: "AP (if engaged)", action: "KEEP ON" },
          { item: "SRS ORDERS", action: "FOLLOW", note: "Full back stick if needed." },
        ],
      },
      {
        when: "Red, landing",
        steps: [
          { item: "GO-AROUND", action: "PERFORM", note: "Flaps and gear as in any go-around, provided the shear is not entered." },
          { item: "AP (if engaged)", action: "KEEP ON" },
        ],
      },
      {
        when: "Amber, on the approach: precautions",
        reference: true,
        steps: [
          { item: "LANDING", action: "DELAY OR DIVERT (CONSIDER)" },
          { item: "RUNWAY", action: "MOST FAVOURABLE" },
          { item: "FLAPS", action: "3" },
          { item: "SPEED", action: "MANAGED (A/THR)" },
          { item: "FDs", action: "BOTH ON" },
          { item: "AP", action: "ENGAGE" },
        ],
      },
    ],
    ref: "FCOM PRO-ABN-80 p.408-409 · QRH 80.12A",
    drills: ["WS_AHEAD"],
  },
  {
    id: "tcas",
    title: "TCAS WARNINGS",
    subtitle: "TA, then RA",
    phase: "In flight",
    tone: "traffic",
    hear: ["TRAFFIC, TRAFFIC (TA)", "CLIMB, CLIMB (RA)"],
    see: ["Red and green sectors on the VSI", "The intruder on the ND"],
    callout: "TCAS, I HAVE CONTROL",
    blocks: [
      { when: "Traffic advisory", steps: [{ item: "MANOEUVRE", action: "NONE ON A TA ALONE" }] },
      {
        when: "Resolution advisory",
        steps: [
          { item: "AP (if engaged)", action: "OFF" },
          { item: "BOTH FDs", action: "OFF", actor: "PM" },
          { item: "PITCH", action: "V/S TO THE GREEN", note: "Smoothly and firmly, within 5 s." },
          { item: "V/S", action: "OUT OF THE RED, NOT EXCESSIVE" },
          { item: "STALL, GPWS, WINDSHEAR", action: "RESPECT" },
          { item: "ATC", action: "NOTIFY", actor: "PM" },
        ],
      },
      { when: "CLIMB RA on final", steps: [{ item: "GO AROUND", action: "PERFORM" }] },
      {
        when: "CLEAR OF CONFLICT",
        steps: [{ item: "NAVIGATION", action: "RESUME, AS CLEARED", note: "AP and FDs back on as wanted." }],
      },
    ],
    ref: "FCOM PRO-ABN-34 p.302 · QRH 34.07A",
    drills: ["TCAS_RA"],
  },
  {
    id: "unreliable-speed",
    title: "UNRELIABLE SPEED",
    subtitle: "Unreliable speed indication / ADR check",
    phase: "In flight",
    tone: "speed",
    see: ["Speeds that disagree or jump", "Pitch, thrust and speed that do not match", "NAV ADR DISAGREE"],
    callout: "UNRELIABLE SPEED",
    caution: "Only the immediate items, if the safe conduct of the flight is impacted.",
    blocks: [
      {
        steps: [
          { item: "AP/FD", action: "OFF" },
          { item: "A/THR", action: "OFF" },
        ],
      },
      {
        when: "Pitch / thrust",
        steps: [
          { item: "Below THR RED ALT", action: "15° / TOGA" },
          { item: "Above THR RED ALT, below FL 100", action: "10° / CLB" },
          { item: "Above THR RED ALT, above FL 100", action: "5° / CLB" },
        ],
      },
      {
        when: "Configuration",
        steps: [
          { item: "FLAPS (CONF 0, 1, 2, 3)", action: "MAINTAIN" },
          { item: "FLAPS (CONF FULL)", action: "SELECT 3, MAINTAIN" },
          { item: "SPEEDBRAKES", action: "CHECK RETRACTED" },
          { item: "L/G", action: "UP" },
        ],
      },
      { when: "At or above MSA or circuit altitude", steps: [{ item: "LEVEL OFF", action: "FOR TROUBLESHOOTING" }] },
    ],
    afterwards: "Then the QRH: the pitch and thrust table to level off, and find the faulty ADR.",
    ref: "FCOM PRO-ABN-34 p.304 · QRH 34.01A",
    drills: ["UNRELIABLE_SPEED"],
  },
  {
    id: "stall-recovery",
    title: "STALL RECOVERY",
    phase: "In flight",
    tone: "stall",
    hear: ["STALL, STALL (and the cricket)"],
    see: ["Buffet", "Any stall indication"],
    blocks: [
      {
        steps: [
          { item: "NOSE DOWN PITCH CONTROL", action: "APPLY", note: "Not enough nose-down authority: reduce thrust." },
          { item: "BANK", action: "WINGS LEVEL" },
        ],
      },
      {
        when: "When out of the stall",
        steps: [
          { item: "THRUST", action: "INCREASE SMOOTHLY" },
          { item: "SPEEDBRAKES", action: "CHECK RETRACTED" },
          { item: "FLIGHT PATH", action: "RECOVER SMOOTHLY" },
        ],
      },
      { when: "Clean, below 20 000 ft", steps: [{ item: "FLAP 1", action: "SELECT" }] },
    ],
    ref: "FCOM PRO-ABN-10 p.54 · QRH 80.08A",
    drills: ["STALL"],
  },
  {
    id: "stall-liftoff",
    title: "STALL WARNING AT LIFT-OFF",
    phase: "Takeoff",
    tone: "stall",
    hear: ["STALL, STALL at lift-off"],
    see: ["In normal law: a damaged angle-of-attack probe"],
    blocks: [
      {
        when: "At the same time",
        steps: [
          { item: "THRUST", action: "TOGA" },
          { item: "PITCH ATTITUDE", action: "15°" },
          { item: "BANK", action: "WINGS LEVEL" },
        ],
      },
    ],
    ref: "FCOM PRO-ABN-10 p.55 · QRH 80.08A",
    drills: [],
  },
  {
    id: "emer-descent",
    title: "EMER DESCENT",
    subtitle: "Immediate actions",
    phase: "In flight",
    tone: "cabin",
    hear: ["The continuous repetitive chime"],
    see: ["CAB PR EXCESS CAB ALT", "Cabin altitude climbing out of control"],
    callout: "EMERGENCY DESCENT",
    blocks: [
      {
        steps: [
          { item: "CREW OXY MASKS", action: "ON" },
          { item: "EMER DESCENT", action: "ANNOUNCE (PA)" },
          { item: "SIGNS", action: "ON" },
          { item: "EMER DESCENT", action: "INITIATE", note: "AP on. On the FCU, right to left: ALT pull, HDG pull, SPD." },
          { item: "THR LEVERS", action: "IDLE", note: "A/THR on: check THR IDLE on the FMA." },
          { item: "SPD BRK", action: "FULL", note: "Let the speed build first: VLS rises." },
        ],
      },
    ],
    afterwards: "Descent established: FL 100 or the minimum safe altitude, ATC, squawk 7700, the rest of the QRH.",
    ref: "FCOM PRO-ABN-80 p.398 · QRH 80.05A",
    drills: ["EMER_DESCENT"],
  },
  {
    id: "loss-of-braking",
    title: "LOSS OF BRAKING",
    phase: "Landing roll",
    tone: "brakes",
    see: ["No deceleration when you brake"],
    callout: "LOSS OF BRAKING",
    blocks: [
      {
        when: "If no braking available",
        steps: [
          { item: "REV", action: "MAX" },
          { item: "BRAKE PEDALS", action: "RELEASE" },
          { item: "A/SKID & N/W STRG", action: "OFF", actor: "PM" },
          { item: "BRAKE PEDALS", action: "PRESS", note: "With care: alternate braking." },
          { item: "MAX BRK PR", action: "1000 PSI" },
        ],
      },
      {
        when: "If still no braking",
        steps: [{ item: "PARKING BRAKE", action: "SHORT, SUCCESSIVE APPLICATIONS", note: "As late and slow as you can." }],
      },
    ],
    ref: "FCOM PRO-ABN-32 p.255 · QRH 32.01A",
    drills: ["LOSS_OF_BRAKING"],
  },
  {
    id: "crew-incapacitation",
    title: "CREW INCAPACITATION",
    phase: "Any phase",
    tone: "crew",
    see: ["The other pilot does not answer, or acts strangely"],
    caution: "Fly the aircraft first.",
    blocks: [
      {
        steps: [
          { item: "CABIN CREW", action: "CALL (PA)", note: "“Purser to the cockpit”." },
          { item: "INCAPACITATED PILOT", action: "RESTRAIN", actor: "CABIN", note: "Harness locked, seat fully aft, back reclined." },
          { item: "REMOVAL", action: "TWO PEOPLE", actor: "CABIN", note: "Else one cabin crew stays with the pilot." },
          { item: "ASSISTANCE", action: "REQUEST", note: "A doctor among the passengers; a qualified pilot on board." },
        ],
      },
    ],
    ref: "FCOM PRO-ABN-80 p.392",
    drills: ["CREW_INCAPACITATION"],
  },
];

// The drills in the catalog for a card (those it names that exist).
export function cardDrills(card: MemoryCard): FailureId[] {
  return card.drills.filter((d): d is FailureId => (FAILURE_IDS as readonly string[]).includes(d));
}

// The card a drill is reviewed on.
export function cardOfDrill(id: string): MemoryCard | undefined {
  return MEMORY_CARDS.find((c) => c.drills.includes(id));
}

export const cardById = (id: string | undefined): MemoryCard | undefined => MEMORY_CARDS.find((c) => c.id === id);

// The steps in order, numbered across the blocks (the memory ones; a
// reference block counts on too).
export const stepCount = (card: MemoryCard): number => card.blocks.reduce((n, b) => n + b.steps.length, 0);
