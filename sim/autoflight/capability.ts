// The landing capability (FCOM PRO-NOR-SRP-01-70 p.678-688, docs/extracts/
// systems/fmgs-inflight.md): each FMGC computes its category, CAT 1, CAT 2,
// CAT 3 SINGLE or CAT 3 DUAL, and the FMA's fourth column shows it while
// the approach mode (APPR) is armed or engaged; "CAT 1" while the radio
// altimeters give no height, above 5,000 ft AGL; below 100 ft RA it is
// frozen until LAND disengages or both APs are off (p.688); a downgrade
// sounds a triple click.
//
// What each category needs is general A320 knowledge (the extracts list
// the categories, not their equipment): CAT 3 DUAL both APs and the A/THR,
// CAT 3 SINGLE one AP and the A/THR, CAT 2 one AP, CAT 1 the FDs alone.
// The game models no failures of the other equipment the FMGC checks.
import type { AutoflightState, Capability } from "./types";

export const CAPABILITY_RA_FT = 5000;
export const CAPABILITY_FROZEN_FT = 100;

const RANK: Record<Capability, number> = { "CAT 1": 1, "CAT 2": 2, "CAT 3 SINGLE": 3, "CAT 3 DUAL": 4 };

// APPR: LOC and G/S armed or engaged (LAND too, from PR 3).
export function approachMode(af: AutoflightState): boolean {
  const loc = af.locArmed || af.lateral === "LOC*" || af.lateral === "LOC";
  const gs = af.gsArmed || af.vertical === "G/S*" || af.vertical === "G/S";
  return loc && gs;
}

export function capabilityOf(af: AutoflightState, raFt: number): Capability | null {
  const ap = af.ap1 || af.ap2;
  if (!approachMode(af) || !(ap || af.fd1 || af.fd2)) return null;
  if (raFt > CAPABILITY_RA_FT) return "CAT 1";
  const athr = af.athr === "ACTIVE";
  if (af.ap1 && af.ap2 && athr) return "CAT 3 DUAL";
  if (ap && athr) return "CAT 3 SINGLE";
  if (ap) return "CAT 2";
  return "CAT 1";
}

// The step's capability, from the last one: frozen below 100 ft while an
// AP flies the approach; a downgrade (a lower category, not its going
// out) is a triple click.
export function capabilityStep(af0: AutoflightState, af: AutoflightState, raFt: number): { capability: Capability | null; click: boolean } {
  const was = af0.capability ?? null;
  const frozen = was !== null && raFt < CAPABILITY_FROZEN_FT && (af.ap1 || af.ap2) && approachMode(af);
  const capability = frozen ? was : capabilityOf(af, raFt);
  const click = was !== null && capability !== null && RANK[capability] < RANK[was];
  return { capability, click };
}

// As the FMA writes it: the category, and SINGLE or DUAL under it.
export function capabilityLines(c: Capability | null | undefined): string[] {
  if (!c) return [];
  if (c === "CAT 3 SINGLE") return ["CAT 3", "SINGLE"];
  if (c === "CAT 3 DUAL") return ["CAT 3", "DUAL"];
  return [c];
}
