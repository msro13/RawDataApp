// Home selects the cockpit and replay exterior independently of the work
// profile: an aircraft in an airline's colours (23 Dec 2026, the user added
// Vueling's and Iberia's). The cockpit follows the aircraft alone.
export const GAME_AIRCRAFT = ["A320", "A350"] as const;
export type GameAircraft = (typeof GAME_AIRCRAFT)[number];

// In the order Home shows them. An aircraft's first is the one its model came in.
export const GAME_LIVERIES = ["lufthansa", "vueling", "delta", "iberia"] as const;
export type GameLivery = (typeof GAME_LIVERIES)[number];
export const LIVERY_INFO: Record<GameLivery, { aircraft: GameAircraft; name: string }> = {
  lufthansa: { aircraft: "A320", name: "Lufthansa" },
  vueling: { aircraft: "A320", name: "Vueling" },
  delta: { aircraft: "A350", name: "Delta" },
  iberia: { aircraft: "A350", name: "Iberia" },
};

export const DEFAULT_GAME_LIVERY: GameLivery = "lufthansa";

export const isGameLivery = (v: unknown): v is GameLivery => GAME_LIVERIES.includes(v as GameLivery);

// What was saved: the livery when it is known and that aircraft's, else the
// aircraft's own (saved before there was a choice), else nothing.
export function savedLivery(aircraft: unknown, livery: unknown): GameLivery | null {
  if (isGameLivery(livery) && LIVERY_INFO[livery].aircraft === aircraft) return livery;
  return GAME_LIVERIES.find((l) => LIVERY_INFO[l].aircraft === aircraft) ?? null;
}

export function parseGameLivery(text: string | null): GameLivery | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { v?: unknown; aircraft?: unknown; livery?: unknown } | null;
    if (o?.v !== 1) return null;
    return savedLivery(o.aircraft === "A321" ? "A320" : o.aircraft, o.livery);
  } catch {
    return null;
  }
}

export const gameLiveryText = (livery: GameLivery) => JSON.stringify({ v: 1, aircraft: LIVERY_INFO[livery].aircraft, livery });
