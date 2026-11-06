// Localizer and glide slope deviation scales (LS on), their magenta
// deviation diamonds, the ILS label and the DME distance.
import React from "react";
import { View } from "react-native";

import { Seg, Txt } from "./prims";
import { COLORS, CX, CY } from "./theme";

type Props = {
  k: number;
  locNorm?: number; // ±1 = 2 dots
  gsNorm?: number; // ±1 = 2 dots
  locValid?: boolean;
  gsValid?: boolean;
  ilsDmeNm?: number;
  dmeShift?: number; // extra drop of the DME readout, which sits by the heading scale
};

const LOC_Y = 794;
const LOC_DOT = 90;
const GS_X = 706;
const GS_DOT = 87;

function Dot({ k, x, y }: { k: number; x: number; y: number }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: (x - 7) * k,
        top: (y - 7) * k,
        width: 14 * k,
        height: 14 * k,
        borderRadius: 7 * k,
        borderWidth: 3.5 * k,
        borderColor: COLORS.white,
      }}
    />
  );
}

function Diamond({ k, x, y }: { k: number; x: number; y: number }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: (x - 11) * k,
        top: (y - 11) * k,
        width: 22 * k,
        height: 22 * k,
        borderWidth: 4 * k,
        borderColor: COLORS.magenta,
        transform: [{ rotate: "45deg" }],
      }}
    />
  );
}

const clamp = (v: number) => Math.max(-1.08, Math.min(1.08, v));

// The scales' dots and the localizer's centre line.
const Scales = React.memo(function Scales({ k }: { k: number }) {
  return (
    <>
      {[-2, -1, 1, 2].map((n) => (
        <Dot key={`l${n}`} k={k} x={CX + n * LOC_DOT} y={LOC_Y} />
      ))}
      <Seg k={k} x1={CX} y1={773} x2={CX} y2={815} w={6} color={COLORS.yellow} />
      {[-2, -1, 1, 2].map((n) => (
        <Dot key={`g${n}`} k={k} x={GS_X} y={CY + n * GS_DOT} />
      ))}
    </>
  );
});

export default function LsScales({ k, locNorm, gsNorm, locValid, gsValid, ilsDmeNm, dmeShift = 0 }: Props) {
  return (
    <>
      <Scales k={k} />
      {locNorm !== undefined && locValid !== false && (
        <Diamond k={k} x={CX + clamp(locNorm) * 2 * LOC_DOT} y={LOC_Y} />
      )}
      {gsNorm !== undefined && gsValid !== false && (
        <Diamond k={k} x={GS_X} y={CY - clamp(gsNorm) * 2 * GS_DOT} />
      )}
      {ilsDmeNm !== undefined && (
        <>
          <Txt k={k} x={636} y={752} size={30} color={COLORS.magenta}>
            ILS
          </Txt>
          <Txt k={k} x={30} y={908 + dmeShift} size={34} color={COLORS.magenta}>
            {ilsDmeNm.toFixed(1)}
          </Txt>
          <Txt k={k} x={30 + (ilsDmeNm.toFixed(1).length + 0.2) * 34 * 0.635} y={912 + dmeShift} size={24} color={COLORS.magenta}>
            NM
          </Txt>
        </>
      )}
    </>
  );
}
