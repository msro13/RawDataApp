// What crosses the web view's bridge to the live 3D cockpit (CockpitView,
// CockpitCanvas). The pose, altitude and V/S go about 30 times a second
// (as the windshield's do, poseTrack.ts); the gauges only when what the
// screens show changes, so their values are rounded to what is drawn.
// Pure: no React, no DOM.
import type { FcuView } from "../fcu/display";
import type { Gauges } from "./instruments";

type Nd = Gauges["nd"];
type Panel = Gauges["panel"];

const to = (v: number, step: number) => Math.round(v / step) * step;

export function gaugesOf(fcu: FcuView, nd: Nd, panel: Panel, thrust: number, lateral: string, vertical: string,
  levers: Pick<Gauges, "flaps" | "speedbrake" | "gearDown" | "stick" | "a320">,
): Gauges {
  return {
    fcu,
    nd: {
      gsKt: Math.round(nd.gsKt),
      tasKt: Math.round(nd.tasKt),
      dmeNm: to(nd.dmeNm, 0.1),
      to: nd.to && { id: nd.to.id, brgDeg: Math.round(nd.to.brgDeg), distNm: to(nd.to.distNm, 0.1) },
    },
    panel: { n1Pct: to(panel.n1Pct, 0.1), gearPos: to(panel.gearPos, 0.01), conf: panel.conf },
    thrust: to(thrust, 0.01),
    stick: levers.stick && {
      side: levers.stick.side, roll: to(levers.stick.roll, 0.01), pitch: to(levers.stick.pitch, 0.01),
    },
    flaps: levers.flaps,
    speedbrake: to(levers.speedbrake, 0.01),
    gearDown: levers.gearDown,
    ...(levers.a320 && { a320: { ...levers.a320, slatIdx: to(levers.a320.slatIdx, 0.05), flapIdx: to(levers.a320.flapIdx, 0.05) } }),
    lateral,
    vertical,
  };
}

// Equal keys, equal screens: nothing to send.
export const gaugesKey = (g: Gauges) => JSON.stringify(g);
