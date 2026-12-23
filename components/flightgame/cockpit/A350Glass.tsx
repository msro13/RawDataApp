// The same React Native components as the flat panel, rendered by RN Web
// inside the cockpit WebView. Keep the native shared value on its side of
// the bridge and drive one shared value here for both pilots.
import React, { memo, useEffect } from "react";
import { useSharedValue } from "react-native-reanimated";

import GameNavDisplay, { type NdData, type NdMode } from "../nd/GameNavDisplay";
import type { NdRoute } from "../nd/route";
import PFD, { type PFDData } from "../pfd/PFD";
import type { PfdLive } from "../pfd/liveData";
import { NAV_SHARE, type FlightFrame } from "./a350Layout";
import type { Gauges } from "./instruments";
import { SIDE } from "./glassProjection";

export type GlassData = {
  pfd: PFDData;
  ls: boolean;
  altLaw: boolean;
  leverMct: number;
  nd: NdData;
  route: NdRoute;
  mode: NdMode;
  rangeNm: number;
};

// A single physical frame for the live instruments, including the settings
// otherwise visible on the model's lower strip. Dimensions are local to
// the display so the rim follows the projection through a turn or zoom.
const bezel: React.CSSProperties = {
  background: "#05090e", borderRadius: 5, overflow: "hidden",
  boxShadow: "0 0 0 5px #111923, 0 0 0 7px #73889a, 0 0 0 15px #435567, 0 0 0 17px #192634, 0 12px 25px 15px #0007",
};

function Configuration({ gauges }: { gauges: Gauges }) {
  const { gearPos, conf } = gauges.panel;
  const gear = gearPos >= 0.99 ? "DOWN" : gearPos <= 0.01 ? "UP" : "TRANSIT";
  return (
    <div style={{ display: "flex", justifyContent: "space-around", alignItems: "center",
      borderTop: "2px solid #536773", height: SIDE * (1 - NAV_SHARE), font: "16px monospace", textAlign: "center" }}>
      {[["L/G", gear], ["SPEED BRK", Math.round(gauges.speedbrake * 100) + "%"], ["FLAPS", conf]].map(([label, value]) => (
        <div key={label}>{label}<div style={{ color: "#47ff9a", fontSize: 21 }}>{value}</div></div>
      ))}
    </div>
  );
}

export const Pair = memo(function Pair({ data: d, live, right, flight, gauges }: {
  data: GlassData;
  live: ReturnType<typeof useSharedValue<PfdLive>>;
  right: boolean;
  flight?: FlightFrame;
  gauges: Gauges;
}) {
  const nav = flight ? SIDE * NAV_SHARE : SIDE;
  const pfd = <PFD width={SIDE} height={SIDE} live={live} data={d.pfd} ls={d.ls} altLaw={d.altLaw}
    leverMct={d.leverMct} compactFma={!flight} />;
  const nd = <GameNavDisplay width={nav} height={nav} live={live} data={d.nd} route={d.route} mode={d.mode} rangeNm={d.rangeNm} />;
  if (flight) {
    // The PFD always starts at x = SIDE in the projected pair. In portrait
    // separate the housings to keep a partial ND out of the forward view.
    const gap = flight.navGap * SIDE;
    return (
      <div style={{ position: "absolute", left: SIDE - nav - gap, width: nav + gap + SIDE,
        height: SIDE, display: "flex", gap, ...(gap ? {} : bezel) }}>
        <div style={{ width: nav, ...(gap ? bezel : {}) }}>{nd}<Configuration gauges={gauges} /></div>
        <div style={{ width: SIDE, ...(gap ? bezel : {}) }}>{pfd}</div>
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: right ? "row-reverse" : "row", width: SIDE * 2, height: SIDE, overflow: "hidden" }}>
      {pfd}
      {nd}
    </div>
  );
});

export function A350Glass({ data, sample, flight, gauges }: {
  data: GlassData; sample: PfdLive; flight?: FlightFrame; gauges: Gauges;
}) {
  const live = useSharedValue(sample);
  useEffect(() => { live.set(sample); }, [live, sample]);
  return (
    <>
      {[false, true].map(right => (
        <div key={String(right)} style={{ position: "absolute", left: 0, top: 0, width: 2 * SIDE, height: SIDE, transformOrigin: "0 0", visibility: "hidden" }}>
          <Pair right={right} data={data} live={live} flight={right ? flight : undefined} gauges={gauges} />
        </div>
      ))}
    </>
  );
}
