// Airbus-style primary flight display, drawn on a square 1000 × 1000 design
// canvas (see theme.ts) and scaled to fit the space it is given.
import React from "react";
import { View } from "react-native";

import AltitudeTape from "./AltitudeTape";
import AttitudeIndicator from "./AttitudeIndicator";
import FMA from "./FMA";
import HeadingTape from "./HeadingTape";
import LsScales from "./LsScales";
import { Box, Txt } from "./prims";
import SpeedTape from "./SpeedTape";
import { COLORS, CX } from "./theme";
import VSI from "./VSI";
import { A350_900 } from "@/sim/aircraft/profiles/a350-900";

export type PFDData = {
  iasKt: number;
  altFt: number;
  vsFpm: number;
  headingDeg: number;
  pitchDeg: number;
  bankDeg: number;
  thrustPct: number;
  n1Pct: number;
  thrustLever: number; // 0..1
  stalled: boolean;
  onGround: boolean;
  crashed: boolean;
  thrustLock: "NONE" | "A.FLOOR" | "TOGA LK";
  speedBrakes: boolean;
  lowEnergy: boolean;
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  vmaxKt?: number;
  greenDotKt?: number;
  sKt?: number;
  fKt?: number;
  vfeNextKt?: number;
  speedTrendKt?: number;
  crashReason?: string;
  locNorm?: number;
  gsNorm?: number;
  locValid?: boolean;
  gsValid?: boolean;
  fpaDeg?: number;
  birdTrackDeg?: number;
  ilsDmeNm?: number;
  ilsCourseDeg?: number;
};

type Props = {
  width: number;
  height: number;
  data: PFDData;
  leverMct?: number;
};

// A game banner (not on the real PFD): text in a box, centred on x.
function Banner({
  k,
  y,
  text,
  color,
  size = 34,
  sub,
}: {
  k: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  sub?: string;
}) {
  const w = (text.length * 0.635 + 1.2) * size;
  const h = size * (sub ? 2.3 : 1.5);
  return (
    <>
      <Box k={k} x={CX - w / 2} y={y - size * 0.75} w={w} h={h} fill="rgba(0,0,0,0.7)" stroke={color} sw={4} />
      <Txt k={k} x={CX} y={y} size={size} color={color} align="center" bold>
        {text}
      </Txt>
      {sub && (
        <Txt k={k} x={CX} y={y + size * 0.95} size={size * 0.5} color={COLORS.white} align="center">
          {sub}
        </Txt>
      )}
    </>
  );
}

export default function PFD({ width, height, data, leverMct = A350_900.leverMct }: Props) {
  const side = Math.max(0, Math.min(width, height));
  const k = side / 1000;

  return (
    <View style={{ width, height, backgroundColor: COLORS.black, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: side, height: side, overflow: "hidden", backgroundColor: COLORS.black }}>
        <AttitudeIndicator
          k={k}
          pitchDeg={data.pitchDeg}
          bankDeg={data.bankDeg}
          headingDeg={data.headingDeg}
          fpaDeg={data.fpaDeg}
          birdTrackDeg={data.birdTrackDeg}
        />
        <LsScales
          k={k}
          locNorm={data.locNorm}
          gsNorm={data.gsNorm}
          locValid={data.locValid}
          gsValid={data.gsValid}
          ilsDmeNm={data.ilsDmeNm}
        />
        <SpeedTape
          k={k}
          iasKt={data.iasKt}
          vlsKt={data.vlsKt}
          vAlphaProtKt={data.vAlphaProtKt}
          vAlphaMaxKt={data.vAlphaMaxKt}
          vmaxKt={data.vmaxKt}
          greenDotKt={data.greenDotKt}
          sKt={data.sKt}
          fKt={data.fKt}
          vfeNextKt={data.vfeNextKt}
          speedTrendKt={data.speedTrendKt}
        />
        <AltitudeTape k={k} altFt={data.altFt} />
        <VSI k={k} vsFpm={data.vsFpm} altFt={data.altFt} />
        <HeadingTape k={k} headingDeg={data.headingDeg} ilsCourseDeg={data.ilsCourseDeg} />
        <FMA k={k} thrustLock={data.thrustLock} thrustLever={data.thrustLever} leverMct={leverMct} />

        {data.stalled && <Banner k={k} y={345} text="STALL" color={COLORS.red} size={40} />}
        {data.lowEnergy && !data.stalled && <Banner k={k} y={655} text="SPEED SPEED SPEED" color={COLORS.amber} size={30} />}
        {data.onGround && !data.crashed && <Banner k={k} y={655} text="GROUND" color={COLORS.amber} size={30} />}
        {data.crashed && (
          <Banner
            k={k}
            y={470}
            text="CRASH"
            color={COLORS.red}
            size={46}
            sub={data.crashReason ? `${data.crashReason} · press ⟲` : "press ⟲ to restart"}
          />
        )}
      </View>
    </View>
  );
}
