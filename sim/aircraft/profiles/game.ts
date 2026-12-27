// The flight model of the aircraft chosen on Home (components/aircraft).
import type { AircraftProfile } from "../profile";
import { A320CEO_CFM56 } from "./a320ceo-cfm56";
import { A350_GAME } from "./a350-game";

export const gameProfile = (aircraft: "A320" | "A350" | undefined): AircraftProfile =>
  aircraft === "A350" ? A350_GAME : A320CEO_CFM56;

// Where its pilot begins the flare, ft RA.
export const flareFtOf = (aircraft: "A320" | "A350" | undefined): number => gameProfile(aircraft).flare!.beginFt;
