// The pilots' PFDs and NDs in the A320's own display units: the game's
// displays, as on the 2D panel, each laid on its glass. In the Flight view
// the pilot's own pair comes forward to be read on a phone, as the A350's.
import React, { useEffect } from "react";
import { useSharedValue } from "react-native-reanimated";

import GameNavDisplay from "../nd/GameNavDisplay";
import PFD from "../pfd/PFD";
import type { PfdLive } from "../pfd/liveData";
import { type GlassData, Pair } from "./A350Glass";
import type { FlightFrame } from "./a350Layout";
import { SIDE } from "./glassProjection";
import type { Gauges } from "./instruments";

const face: React.CSSProperties = {
  position: "absolute", left: 0, top: 0, height: SIDE, transformOrigin: "0 0", visibility: "hidden",
};

export function A320Glass({ data: d, sample, forward, gauges }: {
  data: GlassData; sample: PfdLive; forward?: FlightFrame; gauges: Gauges;
}) {
  const live = useSharedValue(sample);
  useEffect(() => { live.set(sample); }, [live, sample]);
  if (forward) {
    return (
      <div key="forward" style={{ ...face, width: 2 * SIDE }}>
        <Pair right data={d} live={live} flight={forward} gauges={gauges} />
      </div>
    );
  }
  const pfd = <PFD width={SIDE} height={SIDE} live={live} data={d.pfd} ls={d.ls} altLaw={d.altLaw} leverMct={d.leverMct} compactFma />;
  const nd = <GameNavDisplay width={SIDE} height={SIDE} live={live} data={d.nd} route={d.route} mode={d.mode} rangeNm={d.rangeNm} />;
  return (
    <>
      {[pfd, nd, nd, pfd].map((unit, i) => (
        <div key={i} style={{ ...face, width: SIDE, overflow: "hidden" }}>{unit}</div>
      ))}
    </>
  );
}
