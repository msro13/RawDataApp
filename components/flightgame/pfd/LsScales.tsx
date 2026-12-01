// Localizer and glide slope deviation scales (LS on), their magenta
// deviation diamonds, the ILS's ident (the word "ILS" until 1 Dec 2026),
// its frequency and the DME distance, in magenta (FCTM NO-120 p.171: check
// the IDENT on the PFD).
//
// The localizer scale sits between the sphere and the heading scale. In a
// box shorter than the PFD's square (a phone in portrait, under the
// windshield) the heading scale rises over the sphere's foot, and the
// localizer scale rides up with it (`locY`), on a black band across the
// sphere's lowest part, so it is never hidden (found on TestFlight, 13 Nov
// 2026: the heading scale covered it). Raised, the ILS label sits right of
// the scale, past where the diamond goes at full deflection (14 Nov 2026:
// on the scale's end, the diamond lay over it from 1.7 dots right), and
// smaller, to stay clear of the altitude scale's figures.
import React from "react";
import { View } from "react-native";

import { Seg, Txt } from "./prims";
import { COLORS, CX, CY, SPHERE_HALF_W } from "./theme";

type Props = {
  k: number;
  locNorm?: number; // ±1 = 2 dots
  gsNorm?: number; // ±1 = 2 dots
  locValid?: boolean;
  gsValid?: boolean;
  ilsDmeNm?: number;
  ident?: string; // the ILS's ident ("IMM"); without one, "ILS"
  freqMhz?: number; // shown over the DME distance
  dmeShift?: number; // extra drop of the DME readout, which sits by the heading scale
  locY?: number; // the localizer scale's row, when raised above LOC_Y
};

export const LOC_Y = 794;
// The localizer row's centre this far above the heading scale's top, at least.
export const LOC_ABOVE_HDG = 34;
export const BAND_HALF_H = 26;
const LOC_DOT = 90;
const FULL = 1.08; // of two dots: where a deviation diamond stops
const DIAMOND_TIP = 16; // from a diamond's centre to its corner
// Raised, the ILS label starts here: clear of the diamond's corner.
const LOC_LABEL_X = CX + FULL * 2 * LOC_DOT + DIAMOND_TIP + 8;
const LOC_LABEL_SIZE = 24;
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

const clamp = (v: number) => Math.max(-FULL, Math.min(FULL, v));

// The scales' dots and the localizer's centre line.
const Scales = React.memo(function Scales({ k, locY }: { k: number; locY: number }) {
  const raised = locY < LOC_Y;
  return (
    <>
      {raised && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: (CX - SPHERE_HALF_W - 6) * k,
            top: (locY - BAND_HALF_H) * k,
            width: (2 * SPHERE_HALF_W + 12) * k,
            height: (BAND_HALF_H + LOC_ABOVE_HDG) * k,
            backgroundColor: COLORS.black,
          }}
        />
      )}
      {[-2, -1, 1, 2].map((n) => (
        <Dot key={`l${n}`} k={k} x={CX + n * LOC_DOT} y={locY} />
      ))}
      <Seg k={k} x1={CX} y1={locY - 21} x2={CX} y2={locY + 21} w={6} color={COLORS.yellow} />
      {[-2, -1, 1, 2].map((n) => (
        <Dot key={`g${n}`} k={k} x={GS_X} y={CY + n * GS_DOT} />
      ))}
    </>
  );
});

export default function LsScales({ k, locNorm, gsNorm, locValid, gsValid, ilsDmeNm, ident, freqMhz, dmeShift = 0, locY = LOC_Y }: Props) {
  const raised = locY < LOC_Y;
  return (
    <>
      <Scales k={k} locY={locY} />
      {locNorm !== undefined && locValid !== false && (
        <Diamond k={k} x={CX + clamp(locNorm) * 2 * LOC_DOT} y={locY} />
      )}
      {gsNorm !== undefined && gsValid !== false && (
        <Diamond k={k} x={GS_X} y={CY - clamp(gsNorm) * 2 * GS_DOT} />
      )}
      {ilsDmeNm !== undefined && (
        <>
          {/* Raised, the label goes right of the scale, level with it. */}
          <Txt k={k} x={raised ? LOC_LABEL_X : 636} y={raised ? locY : 752} size={raised ? LOC_LABEL_SIZE : 30} color={COLORS.magenta}>
            {ident ?? "ILS"}
          </Txt>
          {freqMhz !== undefined && (
            <Txt k={k} x={30} y={866 + dmeShift} size={28} color={COLORS.magenta}>
              {freqMhz.toFixed(2)}
            </Txt>
          )}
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
