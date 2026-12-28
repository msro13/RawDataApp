// What the ECAM strip and the decks' E/WD write of the aircraft (no React
// here, so the tests load it in plain Node); drawn by Ecam.tsx.
import { confId } from "@/sim/aircraft/aero";
import { idleFor, leverThrust, n1ForFraction, thrustRatings } from "@/sim/aircraft/engines";
import type { AircraftProfile, AutobrakeMode } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import { autobrakeDecelLit } from "@/sim/aircraft/systems";
import { gearNotDown, type OverspeedLimit } from "@/sim/aircraft/warnings";
import type { EcamLine } from "@/sim/failures/airdata";
import { M_TO_FT } from "@/sim/units";
import { isa } from "@/sim/world/atmosphere";

export type PanelData = {
  n1Pct: number;
  tlaN1Pct?: number; // N1 the thrust levers command (white circle); none in reverse
  reverser: number; // 0 stowed … 1 deployed
  slatIdx: number; // surface positions on the E/WD tracks: slats 0–3, flaps 0–4
  flapIdx: number;
  slatTarget: number;
  flapTarget: number;
  conf: string; // slats/flaps configuration selected
  confMoving: boolean;
  autobrake: AutobrakeMode; // armed: its pushbutton's ON light
  decel: boolean; // its DECEL light
  gearPos: number;
  gearNotDown: boolean;
  overspeed: OverspeedLimit | null; // the OVER SPEED warning and its limit
  // A failure's E/WD lines (UNRELIABLE SPEED: sim/failures/airdata.ts).
  ecam?: readonly EcamLine[];
};

// E/WD index positions: slats 18/22/27°, flaps 10/15/20/40°.
const SLAT_STOPS = [0, 18, 22, 27];
const FLAP_STOPS = [0, 10, 15, 20, 40];

function indexOf(deg: number, stops: number[]): number {
  if (deg <= 0) return 0;
  for (let i = 1; i < stops.length; i++) {
    if (deg <= stops[i]) return i - 1 + (deg - stops[i - 1]) / (stops[i] - stops[i - 1]);
  }
  return stops.length - 1;
}

// Slat and flap angles at a (fractional) position on the configuration ladder.
function surfaces(p: AircraftProfile, pos: number) {
  const rows = [{ slatsDeg: 0, flapsDeg: 0 }, ...(p.highLift?.configs ?? [])];
  const last = rows.length - 1;
  const i = Math.max(0, Math.min(last, Math.floor(pos)));
  const j = Math.min(last, i + 1);
  const f = Math.max(0, Math.min(1, pos - i));
  return {
    slats: rows[i].slatsDeg + f * (rows[j].slatsDeg - rows[i].slatsDeg),
    flaps: rows[i].flapsDeg + f * (rows[j].flapsDeg - rows[i].flapsDeg),
  };
}

// The game's runway is at sea level, so altitude is height. overspeed: the
// OVER SPEED warning, which keeps its own memory (sim/aircraft/warnings.ts).
export function panelData(p: AircraftProfile, s: AircraftState, overspeed: OverspeedLimit | null = null): PanelData {
  const now = surfaces(p, s.confPos);
  const target = surfaces(p, s.confTarget);
  let tlaN1Pct: number | undefined;
  if (s.thrustCmd >= 0) {
    const r = thrustRatings(p, Math.max(s.vTAS, 0), isa(-s.z).rho);
    const T = leverThrust(p, s.thrustCmd, r);
    tlaN1Pct = n1ForFraction(p, T / r.toga, idleFor(p, !s.onGround, s.confPos)) * 100;
  }
  return {
    n1Pct: s.n1 * 100,
    tlaN1Pct,
    reverser: s.reverser,
    slatIdx: indexOf(now.slats, SLAT_STOPS),
    flapIdx: indexOf(now.flaps, FLAP_STOPS),
    slatTarget: indexOf(target.slats, SLAT_STOPS),
    flapTarget: indexOf(target.flaps, FLAP_STOPS),
    conf: confId(p, s.confTarget),
    confMoving: s.confPos !== s.confTarget,
    autobrake: s.autobrake,
    decel: autobrakeDecelLit(p, s),
    gearPos: s.gearPos,
    gearNotDown: gearNotDown(p, s, -s.z * M_TO_FT),
    overspeed,
  };
}
