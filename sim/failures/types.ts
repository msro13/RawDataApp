// Failures that call for the memory items (FCOM PRO-ABN-01 p.37), flown
// in the flight game: the aircraft meets the situation, its warnings go
// off, the pilot acts with the cockpit's controls and a debrief scores the
// memory items against the QRH (docs/extracts/abnormal/memory-items.md).
// Decided 18 Nov 2026, the user: the approach and landing failures, from a
// drill list on Home or as a surprise chosen on the setup screen.
import type { Microburst } from "../world/microburst";

// The terrain drills (decided 8 Dec 2026, the user: the EGPWS warning and
// the GPWS cautions on final, PRO-ABN-34 p.278-279): EGPWS_TERRAIN, and
// one caution each in the others, drawn at random from Memory items' one
// row (GPWS_CAUTION_IDS).
export type FailureId =
  | "WINDSHEAR"
  | "WS_AHEAD"
  | "TCAS_RA"
  | "EGPWS_TERRAIN"
  | "GPWS_SINK_RATE"
  | "GPWS_GLIDE_SLOPE"
  | "GPWS_TOO_LOW_GEAR";
export const FAILURE_IDS: readonly FailureId[] = [
  "WINDSHEAR",
  "WS_AHEAD",
  "TCAS_RA",
  "EGPWS_TERRAIN",
  "GPWS_SINK_RATE",
  "GPWS_GLIDE_SLOPE",
  "GPWS_TOO_LOW_GEAR",
];
export const isFailureId = (v: unknown): v is FailureId => FAILURE_IDS.includes(v as FailureId);
// The GPWS cautions: the alert each drill gives.
export type GpwsCaution = "SINK RATE" | "GLIDE SLOPE" | "TOO LOW GEAR";
export const GPWS_CAUTION_IDS = ["GPWS_SINK_RATE", "GPWS_GLIDE_SLOPE", "GPWS_TOO_LOW_GEAR"] as const;
export type GpwsCautionId = (typeof GPWS_CAUTION_IDS)[number];
export const GPWS_CAUTION_OF: Record<GpwsCautionId, GpwsCaution> = {
  GPWS_SINK_RATE: "SINK RATE",
  GPWS_GLIDE_SLOPE: "GLIDE SLOPE",
  GPWS_TOO_LOW_GEAR: "TOO LOW GEAR",
};
export const isGpwsCautionId = (v: unknown): v is GpwsCautionId => GPWS_CAUTION_IDS.includes(v as GpwsCautionId);

// What will happen on this approach.
export type FailurePlan = {
  id: FailureId;
  seed: number; // the surprise's draw, kept for the record
  // The windshear drills' microburst; null for the others.
  microburst: Microburst | null;
  // The weather radar sees the microburst (a wet one): the predictive
  // windshear system gives W/S AHEAD. A dry one only the FAC's reactive
  // detection catches (the WINDSHEAR drill).
  predictive: boolean;
  // W/S AHEAD: a severe microburst, whose amber caution turns into the red
  // warning (a go-around), or a light one that stays a caution (the
  // precautions, then a landing through a light shear).
  escalates: boolean;
  // The TCAS drill's intruder, crossing the final (null for the others).
  traffic: TrafficPlan | null;
  // The EGPWS drill's high ground (sim/failures/terrain.ts); absent or
  // null for the others.
  ridge?: Ridge | null;
  // A GPWS caution drill's alert; absent or null for the others.
  gpws?: GpwsCaution | null;
};

// The EGPWS drill's high ground: a ridge across the final course, its crest
// crestNm from the threshold, crestFt above the sea, its slopes falling off
// along the course with sigmaNm and across it beyond halfWidthNm. Made up
// for the drill (the game's land keeps off every approach).
export type Ridge = {
  crestNm: number;
  crestFt: number;
  sigmaNm: number;
  halfWidthNm: number;
};

// Where the TCAS drill's intruder meets the aircraft: on the final course
// cpaNm from the threshold, belowFt under the height the aircraft will
// have there,
// crossing from the left or the right at crossDeg to the course, level or
// climbing or descending slowly. It is put on its line once the aircraft is
// established on the localizer (sim/failures/tcas.ts).
export type TrafficPlan = {
  cpaNm: number;
  side: "L" | "R"; // where it comes from, seen inbound
  crossDeg: number; // its track's angle to the final course
  speedKt: number; // its ground speed
  vsFpm: number;
  belowFt: number;
};

// The callouts the pilot makes by tapping a chip (decided 18 Nov 2026, the
// user), as FCOM PRO-NOR-SOP-90 prints them.
export type CalloutId =
  | "WINDSHEAR_TOGA"
  | "GO_AROUND_FLAPS"
  | "PULL_UP_TOGA"
  | "TCAS_I_HAVE_CONTROL"
  | "UNRELIABLE_SPEED";
export const CALLOUT_TEXT: Record<CalloutId, string> = {
  WINDSHEAR_TOGA: "WINDSHEAR TOGA",
  GO_AROUND_FLAPS: "GO AROUND – FLAPS",
  PULL_UP_TOGA: "PULL UP TOGA",
  TCAS_I_HAVE_CONTROL: "TCAS, I HAVE CONTROL",
  UNRELIABLE_SPEED: "UNRELIABLE SPEED",
};
export const isCalloutId = (v: unknown): v is CalloutId => typeof v === "string" && v in CALLOUT_TEXT;

// The predictive windshear alert on the PFD: red W/S AHEAD (warning) or
// amber (caution).
export type WsAhead = "RED" | "AMBER";
