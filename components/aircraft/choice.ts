// The aircraft the pilot flies in the app: the A321 or the A350, chosen on
// Home beside the greeting (15 Dec 2026, the user: "easy, intuitive and quick
// to choose one or another"). For now both have the same cockpit and fly the
// same (the A320 profile); each type's own cockpit and flight model come
// later, read from this choice. Not the profile's aircraft, which is the type
// the pilot flies at work (components/tester/profile.ts). Pure, tested in
// components/__tests__/aircraftChoice.test.ts.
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
