// The same React Native components as the flat panel, rendered by RN Web
// inside the cockpit WebView. Keep the native shared value on its side of
// the bridge and drive one shared value here for both pilots.
import React, { memo, useEffect } from "react";
import { useSharedValue } from "react-native-reanimated";

import GameNavDisplay, { type NdData, type NdMode } from "../nd/GameNavDisplay";
import type { NdRoute } from "../nd/route";
import PFD, { type PFDData } from "../pfd/PFD";
import type { PfdLive } from "../pfd/liveData";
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

const Pair = memo(function Pair({ data: d, live, right, gap }: {
  data: GlassData;
  live: ReturnType<typeof useSharedValue<PfdLive>>;
  right: boolean;
  gap: number;
}) {
  return (
    <div style={{ display: "flex", flexDirection: right ? "row-reverse" : "row", width: SIDE * 2 + gap, height: SIDE, overflow: "hidden" }}>
      <PFD width={SIDE} height={SIDE} live={live} data={d.pfd} ls={d.ls} altLaw={d.altLaw} leverMct={d.leverMct} compactFma />
      {gap > 0 && <div style={{ width: gap, flexShrink: 0 }} />}
      <GameNavDisplay width={SIDE} height={SIDE} live={live} data={d.nd} route={d.route} mode={d.mode} rangeNm={d.rangeNm} />
    </div>
  );
});

// `gap`: CSS pixels between a pilot's PFD and ND (the A320's screens stand
// apart, the A350's touch).
export function A350Glass({ data, sample, gap = 0 }: { data: GlassData; sample: PfdLive; gap?: number }) {
  const live = useSharedValue(sample);
  useEffect(() => { live.set(sample); }, [live, sample]);
  return (
    <>
      {[false, true].map(right => (
        <div key={String(right)} style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", visibility: "hidden" }}>
          <Pair right={right} data={data} live={live} gap={gap} />
        </div>
      ))}
    </>
  );
}
