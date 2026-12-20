// Home selects the cockpit and replay exterior independently of the work profile.
export const GAME_AIRCRAFT = ["A320", "A350"] as const;
export type GameAircraft = (typeof GAME_AIRCRAFT)[number];

export const DEFAULT_GAME_AIRCRAFT: GameAircraft = "A320";

export const gameAircraftLabel = (a: GameAircraft) => a;

export function parseGameAircraft(text: string | null): GameAircraft | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { v?: unknown; aircraft?: unknown };
    if (o?.v === 1 && o.aircraft === "A321") return "A320";
    return o && o.v === 1 && GAME_AIRCRAFT.includes(o.aircraft as GameAircraft) ? (o.aircraft as GameAircraft) : null;
  } catch {
    return null;
  }
}

export const gameAircraftText = (aircraft: GameAircraft) => JSON.stringify({ v: 1, aircraft });
