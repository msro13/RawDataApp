// The pilots' PFDs and NDs in both 3D cockpits: the same React Native
// components as the flat panel, rendered by RN Web inside the cockpit's
// WebView, each on its own glass, PFD and ND outboard to inboard, the
// captain's then the first officer's. In the Flight view the first
// officer's two float forward in a housing of their own (glassProjection.ts
// places them; CockpitCanvas moves them). Keep the native shared value on
// its side of the bridge and drive one shared value here for all four.
import React, { memo, useEffect } from "react";
import { useSharedValue } from "react-native-reanimated";

import GameNavDisplay, { type NdData, type NdMode } from "../nd/GameNavDisplay";
import type { NdRoute } from "../nd/route";
import PFD, { type PFDData } from "../pfd/PFD";
import type { PfdLive } from "../pfd/liveData";
import { NAV_SHARE } from "./a350Layout";
import { SIDE } from "./glassProjection";
import type { Gauges } from "./instruments";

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

const face: React.CSSProperties = {
  position: "absolute", left: 0, top: 0, width: SIDE, height: SIDE, transformOrigin: "0 0", visibility: "hidden", overflow: "hidden",
};
// A single physical frame for the floating instruments, its settings strip
// under the ND. Dimensions are local to the display so the rim follows the
// projection through a turn or zoom.
const bezel: React.CSSProperties = {
  background: "#05090e", borderRadius: 5,
  boxShadow: "0 0 0 5px #111923, 0 0 0 7px #73889a, 0 0 0 15px #435567, 0 0 0 17px #192634, 0 12px 25px 15px #0007",
};

function Configuration({ gauges }: { gauges: Gauges }) {
  const { gearPos, conf } = gauges.panel;
  const gear = gearPos >= 0.99 ? "DOWN" : gearPos <= 0.01 ? "UP" : "TRANSIT";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "space-around", alignItems: "center",
      borderTop: "2px solid #536773", height: SIDE * (1 - NAV_SHARE), font: "16px monospace", textAlign: "center" }}>
      {[["L/G", gear], ["SPEED BRK", Math.round(gauges.speedbrake * 100) + "%"], ["FLAPS", conf]].map(([label, value]) => (
        <div key={label}>{label}<div style={{ color: "#47ff9a", fontSize: 21 }}>{value}</div></div>
      ))}
    </div>
  );
}

// The floating pair's housing, two displays wide: the PFD's half on the
// right, the ND's to its left, apart by `gap` where the ND waits off the
// screen's edge.
const Housing = memo(function Housing({ navGap, gauges }: { navGap: number; gauges: Gauges }) {
  const nav = SIDE * NAV_SHARE, gap = navGap * SIDE;
  const half = (left: number, width: number): React.CSSProperties => ({ position: "absolute", left, top: 0, width, height: SIDE, ...(gap ? bezel : {}) });
  return (
    <>
      {gap === 0 && <div style={{ position: "absolute", left: SIDE - nav, top: 0, width: nav + SIDE, height: SIDE, ...bezel }} />}
      <div style={half(SIDE - nav - gap, nav)}><Configuration gauges={gauges} /></div>
      <div style={half(SIDE, SIDE)} />
    </>
  );
});

const Unit = memo(function Unit({ kind, data: d, live, floating }: {
  kind: "pfd" | "nd"; data: GlassData; live: ReturnType<typeof useSharedValue<PfdLive>>; floating: boolean;
}) {
  return kind === "pfd"
    ? <PFD width={SIDE} height={SIDE} live={live} data={d.pfd} ls={d.ls} altLaw={d.altLaw} leverMct={d.leverMct} compactFma={!floating} />
    : <GameNavDisplay width={SIDE} height={SIDE} live={live} data={d.nd} route={d.route} mode={d.mode} rangeNm={d.rangeNm} />;
});

// The housing first, under the displays, then the four of them: the order
// CockpitCanvas places them in.
export function Glass({ data, sample, floating, navGap, gauges }: {
  data: GlassData; sample: PfdLive; floating: boolean; navGap: number; gauges: Gauges;
}) {
  const live = useSharedValue(sample);
  useEffect(() => { live.set(sample); }, [live, sample]);
  return (
    <>
      <div style={{ ...face, width: 2 * SIDE, overflow: "visible" }}><Housing navGap={navGap} gauges={gauges} /></div>
      {(["pfd", "nd", "nd", "pfd"] as const).map((kind, i) => (
        <div key={i} style={face}><Unit kind={kind} data={data} live={live} floating={floating && i >= 2} /></div>
      ))}
    </>
  );
}
