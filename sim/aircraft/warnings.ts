// ECAM warnings the flight game shows.
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";

// L/G GEAR NOT DOWN: the gear is not down and locked below 750 ft RA with
// the thrust levers at IDLE or the flaps lever in 3 or FULL. Simplified:
// both radio altimeters valid, both engines running.
export function gearNotDown(p: AircraftProfile, s: AircraftState, heightFt: number): boolean {
  return (
    !!p.gear &&
    !s.onGround &&
    !s.crashed &&
    s.gearPos < 1 &&
    heightFt < 750 &&
    (s.thrustCmd <= p.idleLeverMax || s.flapsLever >= 3)
  );
}
