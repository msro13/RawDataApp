// Home selects the 3D cockpit independently of the work profile.
// Both game aircraft still use the same flight physics.
export const GAME_AIRCRAFT = ["A321", "A350"] as const;
export type GameAircraft = (typeof GAME_AIRCRAFT)[number];

// The A321 until the pilot chooses: the replay's model is the A321neo.
export const DEFAULT_GAME_AIRCRAFT: GameAircraft = "A321";

export const gameAircraftLabel = (a: GameAircraft) => a;

export function parseGameAircraft(text: string | null): GameAircraft | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { v?: unknown; aircraft?: unknown };
    return o && o.v === 1 && GAME_AIRCRAFT.includes(o.aircraft as GameAircraft) ? (o.aircraft as GameAircraft) : null;
  } catch {
    return null;
  }
}

export const gameAircraftText = (aircraft: GameAircraft) => JSON.stringify({ v: 1, aircraft });
