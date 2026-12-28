// What the pilot chose to practise, and the flight drawn from it: which
// side, exactly when, whether the pilot monitoring reaches for the wrong
// engine, whether the fire takes a second agent. Pure: the randomness is
// passed in.
import type { EfatoPlan, FailureAt } from "./flight";
import { EFATO_KINDS, TAKEOFF, type EfatoAircraft, type EfatoKind } from "./technique";

export const WHEN = ["V1", "AIR", "SURPRISE"] as const;
export type When = (typeof WHEN)[number];
export type What = EfatoKind | "SURPRISE";
export type EfatoChoices = { when: When; what: What; coached: boolean };
export const CHOICES_DEFAULT: EfatoChoices = { when: "V1", what: "FLAMEOUT", coached: true };

const AIR_FT: [number, number] = [40, 800];
const SLIP_CHANCE = 0.4;
const SECOND_AGENT_CHANCE = 0.4;

export function drawPlan(c: EfatoChoices, aircraft: EfatoAircraft, random: () => number): EfatoPlan {
  const kind = c.what === "SURPRISE" ? EFATO_KINDS[Math.min(EFATO_KINDS.length - 1, Math.floor(random() * EFATO_KINDS.length))] : c.what;
  const air = c.when === "AIR" || (c.when === "SURPRISE" && random() < 0.5);
  const at: FailureAt = air
    ? { on: "AIR", raFt: Math.round(AIR_FT[0] + random() ** 1.5 * (AIR_FT[1] - AIR_FT[0])) }
    : { on: "RUNWAY", kt: TAKEOFF.v1Kt + (c.when === "SURPRISE" ? Math.round(random() * 5) : 0) };
  const slips = random() < SLIP_CHANCE;
  const first = random() < 0.5;
  return {
    aircraft,
    kind,
    side: random() < 0.5 ? "L" : "R",
    at,
    coached: c.coached,
    slip: !slips ? null : kind === "FLAMEOUT" || first ? "MASTER" : "FIRE_PB",
    secondAgent: kind === "FIRE" && random() < SECOND_AGENT_CHANCE,
  };
}
