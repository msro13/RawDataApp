// Airbus altitude scale: graduations every 100 ft, labels every 500 ft in
// hundreds of feet, and the yellow window with the hundreds in large digits
// and a rolling drum for the tens.
import React from "react";
import { View } from "react-native";

import { Box, Poly, Seg, Txt } from "./prims";
import { COLORS, CY } from "./theme";

type Props = {
  k: number;
  altFt: number;
};

const X0 = 744;
const X1 = 826;
const Y0 = 238;
const Y1 = 732;
const PX_PER_FT = 0.436;
const W = X1 - X0;
const H = Y1 - Y0;
const C = CY - Y0;

// Window: left part over the tape, taller drum part to its right.
const WIN_TOP = 470;
const WIN_BOTTOM = 530;
const DRUM_X1 = 880;
const DRUM_TOP = 452;
const DRUM_BOTTOM = 548;
const DRUM_STEP = 30;

const hundreds = (ft: number) => {
  const h = Math.round(ft / 100);
  return (h < 0 ? "-" : "") + String(Math.abs(h)).padStart(3, "0");
};

export default function AltitudeTape({ k, altFt }: Props) {
  const span = H / 2 / PX_PER_FT + 100;
  const marks: React.ReactNode[] = [];
  const chevrons: React.ReactNode[] = [];
  for (let v = Math.ceil((altFt - span) / 100) * 100; v <= altFt + span; v += 100) {
    const y = C - (v - altFt) * PX_PER_FT;
    marks.push(<Seg key={`t${v}`} k={k} x1={W - 15} y1={y} x2={W} y2={y} w={4} color={COLORS.white} />);
    if (v % 500 === 0) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={5} y={y} size={34} color={COLORS.white}>
          {hundreds(v)}
        </Txt>
      );
      const cy = y + Y0;
      if (cy > Y0 + 10 && cy < Y1 - 10 && Math.abs(cy - CY) > 40) {
        chevrons.push(
          <Txt key={`c${v}`} k={k} x={743} y={cy} size={24} color={COLORS.white} align="right">
            {">"}
          </Txt>
        );
      }
    }
  }

  // Large digits: thousands and hundreds. Drum: tens in 20 ft steps.
  const big = Math.trunc(altFt / 100);
  const bigText = (altFt < 0 && big === 0 ? "-" : "") + String(big);
  const base = Math.floor(altFt / 20) * 20;
  const frac = (altFt - base) / 20;
  const drumC = CY - DRUM_TOP;
  const drum: React.ReactNode[] = [];
  for (let n = -2; n <= 2; n++) {
    const value = base + n * 20;
    const tens = ((value % 100) + 100) % 100;
    drum.push(
      <Txt
        key={n}
        k={k}
        x={(DRUM_X1 - X1) / 2}
        y={drumC + (frac - n) * DRUM_STEP}
        size={26}
        color={COLORS.green}
        align="center"
      >
        {String(tens).padStart(2, "0")}
      </Txt>
    );
  }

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
        {marks}
      </View>
      {chevrons}

      <Seg k={k} x1={741} y1={Y0} x2={870} y2={Y0} w={5} color={COLORS.tapeEdge} />
      <Seg k={k} x1={741} y1={Y1} x2={870} y2={Y1} w={5} color={COLORS.tapeEdge} />

      {/* Altitude reference line from the sphere to the window. */}
      <Seg k={k} x1={684} y1={CY} x2={X0} y2={CY} w={8} color={COLORS.yellow} />

      <Box k={k} x={X0} y={WIN_TOP} w={W} h={WIN_BOTTOM - WIN_TOP} fill={COLORS.black} />
      <Box k={k} x={X1} y={DRUM_TOP} w={DRUM_X1 - X1} h={DRUM_BOTTOM - DRUM_TOP} fill={COLORS.black} />
      <Txt k={k} x={X1 - 1} y={CY} size={42} color={COLORS.green} align="right">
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
        {drum}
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

      {/* Barometric reference: the game flies standard pressure, QNH 1013. */}
      <Txt k={k} x={748} y={818} size={30} color={COLORS.white}>
        QNH
      </Txt>
      <Txt k={k} x={818} y={818} size={32} color={COLORS.cyan}>
        1013
      </Txt>
    </>
  );
}
