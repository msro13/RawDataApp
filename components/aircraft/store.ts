// The aircraft chosen on Home (choice.ts), kept on the device.
import { createStore } from "@/components/storage/store";

import { DEFAULT_GAME_AIRCRAFT, gameAircraftText, parseGameAircraft, type GameAircraft } from "./choice";

export const gameAircraftStore = createStore<GameAircraft>("game-aircraft.json", parseGameAircraft, DEFAULT_GAME_AIRCRAFT, gameAircraftText);

export const useGameAircraft = gameAircraftStore.use;

export const setGameAircraft = (a: GameAircraft) => gameAircraftStore.set(a);
