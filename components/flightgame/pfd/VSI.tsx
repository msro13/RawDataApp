// Airbus vertical speed scale: ±6,000 fpm, non-linear so the needle is
// precise near zero, with a needle pointing from a pivot off the right edge
// and a readout in hundreds of fpm.
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { MOVING, type PfdLiveValue } from "./live";
import { Box, Seg, Txt } from "./prims";
import { COLORS, CY } from "./theme";

type Props = {
  k: number;
  live: PfdLiveValue; // the needle and the readout move with its vertical speed
  vsFpm: number; // the readout's value and the colour
  altFt: number; // height above the runway, for the amber thresholds
  // A TCAS RA's sectors (sim/world/traffic.ts): the vertical speeds to fly
  // in (green) and to stay out of (red), fpm.
  raSectors?: { red: [number, number]; green: [number, number] } | null;
  // Zero line and scale ends; a taller PFD lengthens the scale.
  cy?: number;
  y0?: number;
  y1?: number;
};

// Position as a fraction of the half-height: 1,000 fpm → 0.55,
// 2,000 → 0.77, 6,000 → 1.0 (measured from the A320/A350 PFD layout).
const MAX_FPM = 6000;
const SCALE: [number, number][] = [
  [0, 0],
  [1000, 0.55],
  [2000, 0.77],
  [MAX_FPM, 1],
];

export function fpmToUnit(fpm: number): number {
  "worklet";
  const a = Math.min(Math.abs(fpm), MAX_FPM);
  for (let k = 1; k < SCALE.length; k++) {
    const [v1, u1] = SCALE[k];
    if (a <= v1) {
      const [v0, u0] = SCALE[k - 1];
      return Math.sign(fpm) * (u0 + ((a - v0) / (v1 - v0)) * (u1 - u0));
    }
  }
  return Math.sign(fpm);
}

// Green normally; amber beyond the scale or when sinking fast close to the
// ground (Airbus thresholds).
function isAmber(fpm: number, altFt: number): boolean {
  return (
    Math.abs(fpm) > MAX_FPM ||
    (fpm < -2000 && altFt < 2500) ||
    (fpm < -1200 && altFt < 1000)
  );
}

const X0 = 906;
const X1 = 970;
// ±6,000 fpm sits this far inside the ends of the scale.
const END_MARGIN = 35;
const TAPER_X = 941; // the top and bottom ends narrow to here
const TAPER_H = 80;
const TIP_X = 930;
const PIVOT_X = 1060;

// The needle: drawn level, NEEDLE long from the pivot, then turned about
// the pivot and stretched to the tip.
const NEEDLE = PIVOT_X - TIP_X;
const NEEDLE_W = 5;

const Scale = React.memo(function Scale({ k, cy, Y0, Y1, HALF }: { k: number; cy: number; Y0: number; Y1: number; HALF: number }) {
  const yOf = (fpm: number) => cy - fpmToUnit(fpm) * HALF;
  const scale: React.ReactNode[] = [];
  for (const t of [1, 2, 6]) {
    for (const s of [1, -1]) {
      const y = yOf(s * t * 1000);
      scale.push(
        <Txt key={`l${s * t}`} k={k} x={911} y={y} size={27} color={COLORS.white}>
          {String(t)}
        </Txt>,
        <Box key={`b${s * t}`} k={k} x={934} y={y - 4} w={9} h={8} fill={COLORS.white} />
      );
    }
  }
  for (const t of [0.5, 1.5]) {
    for (const s of [1, -1]) {
      const y = yOf(s * t * 1000);
      scale.push(<Seg key={`d${s * t}`} k={k} x1={934} y1={y} x2={950} y2={y} w={4} color={COLORS.white} />);
    }
  }

  return (
    <>
      <Box k={k} x={X0} y={Y0} w={X1 - X0} h={Y1 - Y0} fill={COLORS.tape} />
      {/* Black corner triangles narrow the scale at both ends. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: TAPER_X * k,
          top: Y0 * k,
          width: 0,
          height: 0,
          borderTopWidth: TAPER_H * k,
          borderLeftWidth: (X1 - TAPER_X) * k,
          borderTopColor: COLORS.black,
          borderLeftColor: "transparent",
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: TAPER_X * k,
          top: (Y1 - TAPER_H) * k,
          width: 0,
          height: 0,
          borderBottomWidth: TAPER_H * k,
          borderLeftWidth: (X1 - TAPER_X) * k,
          borderBottomColor: COLORS.black,
          borderLeftColor: "transparent",
        }}
      />
      {scale}
      <Seg k={k} x1={908} y1={cy} x2={950} y2={cy} w={8} color={COLORS.yellow} />
    </>
  );
});

// A TCAS RA's red and green sectors, as bands beside the scale's marks,
// under the needle, clear of the figures (FCOM DSC-34-80: the vertical
// speed scale's red and green areas).
const SECTOR_X0 = 951;
const SECTOR_W = 13;
const RaSectorBands = React.memo(function RaSectorBands({
  k,
  cy,
  HALF,
  red,
  green,
}: {
  k: number;
  cy: number;
  HALF: number;
  red: [number, number];
  green: [number, number];
}) {
  const band = ([lo, hi]: [number, number], color: string) => {
    const top = cy - fpmToUnit(hi) * HALF;
    const bottom = cy - fpmToUnit(lo) * HALF;
    return <Box k={k} x={SECTOR_X0} y={top} w={SECTOR_W} h={bottom - top} fill={color} />;
  };
  return (
    <>
      {band(red, COLORS.red)}
      {band(green, COLORS.green)}
    </>
  );
});

// Redrawn only when the readout or the colour changes.
export default function VSI({ vsFpm, altFt, raSectors, ...rest }: Props) {
  const readout = Math.abs(vsFpm) >= 200 ? String(Math.min(99, Math.round(Math.abs(vsFpm) / 100))).padStart(2, "0") : undefined;
  return (
    <Needle
      {...rest}
      readoutText={readout}
      up={vsFpm > 0}
      color={isAmber(vsFpm, altFt) ? COLORS.amber : COLORS.green}
      ra={raSectors ?? null}
    />
  );
}

const Needle = React.memo(function Needle({
  k,
  live,
  readoutText,
  up,
  color,
  cy = CY,
  y0: Y0 = 185,
  y1: Y1 = 815,
  ra,
}: Omit<Props, "vsFpm" | "altFt" | "raSectors"> & {
  readoutText?: string;
  up: boolean;
  color: string;
  ra: { red: [number, number]; green: [number, number] } | null;
}) {
  const HALF = Math.min(cy - Y0, Y1 - cy) - END_MARGIN; // ±6,000 fpm
  const needle = useAnimatedStyle(() => {
    const rise = fpmToUnit(live.get().vsFpm) * HALF; // tip above the zero line
    return {
      transform: [{ rotate: `${Math.atan2(rise, NEEDLE)}rad` }, { scaleX: Math.hypot(rise, NEEDLE) / NEEDLE }],
    };
  });
  // The readout beside the tip.
  const readout = useAnimatedStyle(() => ({
    transform: [{ translateY: -fpmToUnit(live.get().vsFpm) * HALF * k }],
  }));

  return (
    <>
      <Scale k={k} cy={cy} Y0={Y0} Y1={Y1} HALF={HALF} />
      {ra && <RaSectorBands k={k} cy={cy} HALF={HALF} red={ra.red} green={ra.green} />}

      {/* Needle, visible only over the scale. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: X0 * k,
          top: Y0 * k,
          width: (X1 - X0) * k,
          height: (Y1 - Y0) * k,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[MOVING, 
            {
              position: "absolute",
              left: (TIP_X - X0) * k,
              top: (cy - Y0 - NEEDLE_W / 2) * k,
              width: NEEDLE * k,
              height: NEEDLE_W * k,
              backgroundColor: color,
              transformOrigin: "100% 50%",
            },
            needle,
          ]}
        />
      </View>

      {readoutText !== undefined && (
        <Animated.View
          pointerEvents="none"
          style={[MOVING, { position: "absolute", left: 0, top: 0, width: 1000 * k, height: 1000 * k }, readout]}
        >
          <Box k={k} x={TIP_X} y={up ? cy - 40 : cy + 6} w={38} h={34} fill={COLORS.black} />
          <Txt k={k} x={TIP_X + 19} y={up ? cy - 23 : cy + 23} size={26} color={color} align="center">
            {readoutText}
          </Txt>
        </Animated.View>
      )}
    </>
  );
});
