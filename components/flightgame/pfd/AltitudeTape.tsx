// Airbus altitude scale: graduations every 100 ft, labels every 500 ft in
// hundreds of feet, and the yellow window with the hundreds in large digits
// and a rolling drum for the tens. The FCU's selected altitude in cyan: a
// box with its value on the scale, or its value above or below the scale
// when out of view; the window's digits amber below a CAT I's DA (the
// MCDU's BARO minimum) (general A320 knowledge: the extracts have no PFD
// figure; added 1 Dec 2026).
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { MOVING, type PfdLiveValue, snap } from "./live";
import { Box, Poly, Seg, Txt } from "./prims";
import { COLORS, CY } from "./theme";

type Props = {
  k: number;
  live: PfdLiveValue; // the tape and the drum move with its altitude
  altFt: number; // what is drawn around
  // Reference line and tape ends; a taller PFD lengthens the tape.
  cy?: number;
  y0?: number;
  y1?: number;
  // The red ground reference beside the tape, from the radio height (A320).
  groundRef?: boolean;
  selAltFt?: number; // the FCU's selected altitude
  mdaFt?: number; // the DA: the digits amber below it
};

const X0 = 744;
const X1 = 826;
const PX_PER_FT = 0.436;
const W = X1 - X0;

// Window, relative to the reference line: left part over the tape, taller
// drum part to its right.
const WIN_HALF = 30;
const DRUM_X1 = 880;
const DRUM_HALF = 48;
const DRUM_STEP = 30;
// Ground reference (A32NX): a red bar right of the tape, from its bottom up
// to the ground's level, shown at 570 ft of radio height and below.
const GROUND_REF_FT = 570;
const GROUND_REF_W = 18;

const hundreds = (ft: number) => {
  const h = Math.round(ft / 100);
  return (h < 0 ? "-" : "") + String(Math.abs(h)).padStart(3, "0");
};

// The tape's graduations on the strip (see live.ts), drawn around `base`
// (a multiple of 100 ft) for `span` ft either side; C: 0 ft in strip
// coordinates. With `chevrons`, only the chevrons beside the 500 ft labels.
const Strip = React.memo(function Strip({
  k,
  base,
  span,
  C,
  chevrons = false,
}: {
  k: number;
  base: number;
  span: number;
  C: number;
  chevrons?: boolean;
}) {
  const marks: React.ReactNode[] = [];
  for (let v = Math.ceil((base - span) / 100) * 100; v <= base + span; v += 100) {
    const y = C - v * PX_PER_FT;
    if (chevrons) {
      if (v % 500 === 0) {
        marks.push(
          <Txt key={`c${v}`} k={k} x={743} y={y} size={24} color={COLORS.white} align="right">
            {">"}
          </Txt>
        );
      }
      continue;
    }
    marks.push(<Seg key={`t${v}`} k={k} x1={W - 15} y1={y} x2={W} y2={y} w={4} color={COLORS.white} />);
    if (v % 500 === 0) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={5} y={y} size={34} color={COLORS.white}>
          {hundreds(v)}
        </Txt>
      );
    }
  }
  return <>{marks}</>;
});

// The drum's tens in 20 ft steps, drawn around `base` (a multiple of 20 ft);
// C: 0 ft in drum coordinates.
const Drum = React.memo(function Drum({ k, base, C, color }: { k: number; base: number; C: number; color: string }) {
  const drum: React.ReactNode[] = [];
  for (let n = -3; n <= 3; n++) {
    const value = base + n * 20;
    const tens = ((value % 100) + 100) % 100;
    drum.push(
      <Txt
        key={value}
        k={k}
        x={(DRUM_X1 - X1) / 2}
        y={C - (value / 20) * DRUM_STEP}
        size={26}
        color={color}
        align="center"
      >
        {String(tens).padStart(2, "0")}
      </Txt>
    );
  }
  return <>{drum}</>;
});

// The selected altitude's symbol on the scale: a cyan box with its value.
const SEL_HALF = 20;

// Redrawn only when the strip, the drum or the large digits need drawing
// for another altitude.
export default function AltitudeTape({ altFt, selAltFt, mdaFt, ...rest }: Props) {
  const big = Math.trunc(altFt / 100);
  const bigText = (altFt < 0 && big === 0 ? "-" : "") + String(big);
  // Out of the scale's view (its ends, less the symbol's half), the value
  // shows above or below it instead.
  const cy = rest.cy ?? CY;
  const upFt = (cy - (rest.y0 ?? 238) - SEL_HALF) / PX_PER_FT;
  const downFt = ((rest.y1 ?? 732) - cy - SEL_HALF) / PX_PER_FT;
  const selOff =
    selAltFt === undefined ? undefined : selAltFt - altFt > upFt ? "above" : altFt - selAltFt > downFt ? "below" : undefined;
  return (
    <Tape
      {...rest}
      base={snap(altFt, 100)}
      drumBase={snap(altFt, 20)}
      bigText={bigText}
      digits={mdaFt !== undefined && altFt < mdaFt ? COLORS.amber : COLORS.green}
      selAltFt={selAltFt}
      selOff={selOff}
    />
  );
}

const Tape = React.memo(function Tape({
  k,
  live,
  base,
  drumBase,
  bigText,
  cy = CY,
  y0: Y0 = 238,
  y1: Y1 = 732,
  groundRef = false,
  digits,
  selAltFt,
  selOff,
}: Omit<Props, "altFt" | "mdaFt"> & { base: number; drumBase: number; bigText: string; digits: string; selOff?: "above" | "below" }) {
  const H = Y1 - Y0;
  const C = cy - Y0;
  const WIN_TOP = cy - WIN_HALF;
  const WIN_BOTTOM = cy + WIN_HALF;
  const DRUM_TOP = cy - DRUM_HALF;
  const DRUM_BOTTOM = cy + DRUM_HALF;
  const span = Math.max(C, H - C) / PX_PER_FT + 200;
  // The strip and the chevrons slide with the altitude, the drum with it
  // in 20 ft steps.
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: live.get().altFt * PX_PER_FT * k }] }));
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: (live.get().altFt / 20) * DRUM_STEP * k }] }));
  // The bar's top at the ground's level: the radio height below the
  // reference line (pushed out of its clip above 570 ft).
  const groundStyle = useAnimatedStyle(() => {
    const ra = live.get().raFt;
    return { transform: [{ translateY: (ra <= GROUND_REF_FT ? Math.max(0, ra) * PX_PER_FT : H) * k }] };
  });
  // Chevrons along the tape, away from the window.
  const chevronClips = [
    [Y0 + 10, cy - 40],
    [cy + 40, Y1 - 10],
  ].map(([top, bottom]) => (
    <View
      key={top}
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: top * k,
        width: X0 * k,
        height: Math.max(0, bottom - top) * k,
        overflow: "hidden",
      }}
    >
      <Animated.View style={[MOVING, { position: "absolute", left: 0, top: (Y0 - top) * k, width: X0 * k, height: H * k }, slide]}>
        <Strip k={k} base={base} span={span} C={C} chevrons />
      </Animated.View>
    </View>
  ));


  return (
    <>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: X0 * k,
          top: Y0 * k,
          width: W * k,
          height: H * k,
          backgroundColor: COLORS.tape,
          overflow: "hidden",
        }}
      >
        <Animated.View style={[MOVING, { position: "absolute", left: 0, top: 0, width: W * k, height: H * k }, slide]}>
          <Strip k={k} base={base} span={span} C={C} />
          {selAltFt !== undefined && (
            <>
              <Box k={k} x={3} y={C - selAltFt * PX_PER_FT - SEL_HALF} w={W - 6} h={2 * SEL_HALF} stroke={COLORS.cyan} sw={4} />
              <Txt k={k} x={W / 2} y={C - selAltFt * PX_PER_FT} size={26} color={COLORS.cyan} align="center">
                {String(Math.round(selAltFt))}
              </Txt>
            </>
          )}
        </Animated.View>
      </View>
      {chevronClips}
      {groundRef && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: X1 * k,
            top: cy * k,
            width: GROUND_REF_W * k,
            height: Math.max(0, Y1 - cy) * k,
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={[MOVING, { position: "absolute", left: 0, top: 0, width: GROUND_REF_W * k, height: H * k, backgroundColor: COLORS.red }, groundStyle]}
          />
        </View>
      )}

      <Seg k={k} x1={741} y1={Y0} x2={870} y2={Y0} w={5} color={COLORS.tapeEdge} />
      <Seg k={k} x1={741} y1={Y1} x2={870} y2={Y1} w={5} color={COLORS.tapeEdge} />

      {/* Altitude reference line from the sphere to the window. */}
      <Seg k={k} x1={684} y1={cy} x2={X0} y2={cy} w={8} color={COLORS.yellow} />

      <Box k={k} x={X0} y={WIN_TOP} w={W} h={WIN_BOTTOM - WIN_TOP} fill={COLORS.black} />
      <Box k={k} x={X1} y={DRUM_TOP} w={DRUM_X1 - X1} h={DRUM_BOTTOM - DRUM_TOP} fill={COLORS.black} />
      {/* Large digits: thousands and hundreds. */}
      <Txt k={k} x={X1 - 1} y={cy} size={42} color={digits} align="right">
        {bigText}
      </Txt>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: X1 * k,
          top: DRUM_TOP * k,
          width: (DRUM_X1 - X1) * k,
          height: (DRUM_BOTTOM - DRUM_TOP) * k,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[MOVING, { position: "absolute", left: 0, top: 0, width: (DRUM_X1 - X1) * k, height: (DRUM_BOTTOM - DRUM_TOP) * k }, roll]}
        >
          <Drum k={k} base={drumBase} C={cy - DRUM_TOP} color={digits} />
        </Animated.View>
      </View>
      <Poly
        k={k}
        pts={[
          [X0, WIN_TOP],
          [X1, WIN_TOP],
          [X1, DRUM_TOP],
          [DRUM_X1, DRUM_TOP],
          [DRUM_X1, DRUM_BOTTOM],
          [X1, DRUM_BOTTOM],
          [X1, WIN_BOTTOM],
          [X0, WIN_BOTTOM],
        ]}
        color={COLORS.yellow}
      />

      {/* The selected altitude out of the scale's view. */}
      {selOff && selAltFt !== undefined && (
        <Txt k={k} x={(X0 + X1) / 2} y={selOff === "above" ? Y0 - 24 : Y1 + 30} size={30} color={COLORS.cyan} align="center">
          {String(Math.round(selAltFt))}
        </Txt>
      )}

      {/* Barometric reference: the game flies standard pressure, QNH 1013. */}
      <Txt k={k} x={748} y={Y1 + 86} size={30} color={COLORS.white}>
        QNH
      </Txt>
      <Txt k={k} x={818} y={Y1 + 86} size={32} color={COLORS.cyan}>
        1013
      </Txt>
    </>
  );
});
