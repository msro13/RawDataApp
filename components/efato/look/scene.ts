// What the flight deck shows while the engine failure practice looks at one
// of its controls: the deck's own readings (cockpit/instruments.ts), where
// the levers and the switches are, and the lights of the FIRE pushbuttons
// and the agents. From the exercise's state.
import { gaugesOf } from "@/components/flightgame/cockpit/feed";
import type { Gauges } from "@/components/flightgame/cockpit/instruments";
import { panelData } from "@/components/flightgame/ecamData";
import { fcuView } from "@/components/flightgame/fcu/display";
import type { PfdLive } from "@/components/flightgame/pfd/liveData";
import type { EcamLine } from "@/sim/failures/airdata";
import { P } from "@/sim/efato/flight";
import { indications } from "@/sim/efato/engines";
import type { EfatoWorld } from "@/sim/efato/game";
import type { Side } from "@/sim/efato/technique";
import { MS_TO_KT } from "@/sim/units";

import { ecamPage, type EcamRow } from "../display";
import type { Lights } from "./rig";

export type LookScene = {
  pose: { pitchDeg: number; bankDeg: number; headingDeg: number; iasKt: number; simSeconds: number };
  altFt: number;
  vsFpm: number;
  gauges: Gauges;
  levers: readonly [number, number]; // 1 and 2, 0 IDLE … 1 TOGA
  ign: boolean;
  off: readonly [boolean, boolean]; // the engine masters
  ta: boolean; // the TCAS on TA
  lights: Lights;
};

const pair = <T,>(side: Side, mine: T, other: T): readonly [T, T] => (side === "L" ? [mine, other] : [other, mine]);
const KIND: Record<EcamRow["tone"], EcamLine["kind"]> = { RED: "title", AMBER: "title", INOP: "title", HEAD: "condition", COND: "condition", ACTION: "action", NOTE: "note" };

export function sceneOf(w: EfatoWorld, live: PfdLive, levers: readonly [number, number]): LookScene {
  const { f, ecam: e, plan } = w;
  const af = f.af.af;
  const panel = panelData(P, f.s);
  const both = indications(w);
  const rows = ecamPage(w).rows;
  const ecam: EcamLine[] = rows.length
    ? rows.map((r) => ({ text: r.text, ...(r.value ? { value: r.value } : {}), kind: KIND[r.tone] }))
    : [{ text: "T.O INHIBIT", kind: "note" }];
  const engine = (side: Side) => {
    const { n1, egtC, n2, ff } = both[side];
    return { n1: Math.round(n1 * 2) / 2, egtC: Math.round(egtC / 5) * 5, n2: Math.round(n2), ff: Math.round(ff / 100) * 100 };
  };
  const wrong = w.doomed?.how === "WRONG_ENGINE";
  const agent2 = e.done.includes("AGENT2");
  return {
    pose: {
      pitchDeg: Math.round(live.pitchDeg * 2) / 2,
      bankDeg: Math.round(live.bankDeg),
      headingDeg: Math.round(live.headingDeg),
      iasKt: Math.round(live.iasKt),
      simSeconds: Math.round(f.t),
    },
    altFt: Math.round(live.altFt / 10) * 10,
    vsFpm: Math.round(live.vsFpm / 100) * 100,
    gauges: {
      ...gaugesOf(
        fcuView(af, {}, f.t),
        { gsKt: f.s.vTAS * MS_TO_KT, tasKt: f.s.vTAS * MS_TO_KT, dmeNm: Math.round(Math.abs(w.r.alongM) / 185.2) / 10, to: undefined },
        { ...panel, gearPos: Math.round(panel.gearPos * 10) / 10 },
        0,
        "",
        "",
        {
          flaps: w.flapsLever,
          speedbrake: 0,
          gearDown: w.gearDown,
          a320:
            plan.aircraft === "A320"
              ? {
                  autobrake: w.gearDown ? "MAX" : "OFF",
                  decel: false,
                  slatIdx: panel.slatIdx,
                  flapIdx: panel.flapIdx,
                  confMoving: panel.confMoving,
                  gearNotDown: false,
                  overspeed: null,
                  ecam,
                  armed: false,
                  warn: w.master === "WARN",
                  caut: w.master === "CAUT",
                  fd: [af.fd1, af.fd2],
                  ls: false,
                }
              : undefined,
        }
      ),
      engines: [engine("L"), engine("R")],
    },
    levers: [Math.round(levers[0] * 100) / 100, Math.round(levers[1] * 100) / 100],
    ign: e.done.includes("IGN") || e.done.includes("SD_IGN"),
    off: wrong && e.step === "MASTER" ? pair(e.hand ?? plan.side, true, false) : pair(plan.side, e.masterT !== null, false),
    ta: e.done.includes("SD_TCAS"),
    lights: {
      fire: pair(plan.side, plan.kind === "FIRE" && w.marks.alertT !== null && !e.fireOut, false),
      squib: wrong && e.step === "FIRE_PB" ? pair(e.hand ?? plan.side, true, false) : pair(plan.side, e.fireT !== null, false),
      disch: [pair(plan.side, e.agentT !== null, false), pair(plan.side, agent2, false)],
    },
  };
}

