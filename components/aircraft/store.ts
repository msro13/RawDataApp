// The aircraft and its livery chosen on Home (choice.ts), kept on the device.
import { createStore } from "@/components/storage/store";

import { DEFAULT_GAME_LIVERY, gameLiveryText, LIVERY_INFO, parseGameLivery, type GameAircraft, type GameLivery } from "./choice";

export const gameLiveryStore = createStore<GameLivery>("game-aircraft.json", parseGameLivery, DEFAULT_GAME_LIVERY, gameLiveryText);

export const useGameLivery = gameLiveryStore.use;

export const setGameLivery = (l: GameLivery) => gameLiveryStore.set(l);

export function useGameAircraft(): GameAircraft | undefined {
  const livery = useGameLivery();
  return livery && LIVERY_INFO[livery].aircraft;
}
