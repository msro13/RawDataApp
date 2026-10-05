// Airbus speed scale: a grey tape that moves behind a fixed yellow
// reference. There is no digital speed readout, as on the aircraft. The
// characteristic speed bands are drawn on the right edge of the tape.
import React from "react";
import { View } from "react-native";

import { FillTri, Seg, Txt } from "./prims";
import { COLORS, CY } from "./theme";

type Props = {
  k: number;
  iasKt: number;
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  vmaxKt?: number;
  greenDotKt?: number;
  sKt?: number;
  fKt?: number;
  vfeNextKt?: number;
  speedTrendKt?: number;
  // Reference line and tape ends; a taller PFD lengthens the tape.
  cy?: number;
  y0?: number;
  y1?: number;
};

const X0 = 21; // tape left edge
const X1 = 147; // tape right edge
const PX_PER_KT = 6;
const MIN_KT = 30; // the scale starts at 30 kt
const BAND_X = 134;
const BAND_W = 11;
const STRIPE = 11;

const W = X1 - X0;

function Band({
  k,
  from,
  to,
  ias,
  color,
  stripe,
  C,
  H,
}: {
  k: number;
  from: number;
  to: number;
  ias: number;
  color: string;
  stripe?: string;
  C: number; // reference line in tape coordinates
  H: number; // tape height
}) {
  const yOf = (v: number) => C - (v - ias) * PX_PER_KT;
  const top = Math.max(0, Math.min(yOf(from), yOf(to)));
  const bottom = Math.min(H, Math.max(yOf(from), yOf(to)));
  if (bottom <= top) return null;
  // Stripes stay attached to the speeds as the tape moves.
  const stripes: React.ReactNode[] = [];
  if (stripe) {
    const anchor = yOf(0);
    const first = anchor + Math.floor((top - anchor) / (2 * STRIPE)) * 2 * STRIPE;
    for (let y = first; y < bottom; y += 2 * STRIPE) {
      const s = Math.max(y, top);
      const e = Math.min(y + STRIPE, bottom);
      if (e > s) {
        stripes.push(
          <View
            key={y}
            style={{
              position: "absolute",
              left: 0,
              top: (s - top) * k,
              width: BAND_W * k,
              height: (e - s) * k,
              backgroundColor: stripe,
            }}
          />
        );
      }
    }
  }
  return (
    <View
      style={{
        position: "absolute",
        left: (BAND_X - X0) * k,
        top: top * k,
        width: BAND_W * k,
        height: (bottom - top) * k,
        backgroundColor: color,
        overflow: "hidden",
      }}
    >
      {stripes}
    </View>
  );
}

// Speed trend shown from 2 kt in 10 s, as on the aircraft.
const TREND_MIN_KT = 2;

export default function SpeedTape({
  k,
  iasKt,
  vlsKt,
  vAlphaProtKt,
  vAlphaMaxKt,
  vmaxKt,
  greenDotKt,
  sKt,
  fKt,
  vfeNextKt,
  speedTrendKt = 0,
  cy = CY,
  y0: Y0 = 253,
  y1: Y1 = 765,
}: Props) {
  const H = Y1 - Y0;
  const C = cy - Y0; // reference line in tape coordinates
  const ias = Math.max(0, iasKt);
  // Screen y of a speed, and whether it is on the visible part of the tape.
  const yAt = (v: number) => cy - (v - ias) * PX_PER_KT;
  const inView = (v: number | undefined): v is number =>
    v !== undefined && yAt(v) > Y0 + 8 && yAt(v) < Y1 - 8;
  // Speed trend arrow from the reference line to the speed in 10 s.
  const trendTip = Math.max(Y0 + 4, Math.min(Y1 - 4, cy - speedTrendKt * PX_PER_KT));
  const trendUp = speedTrendKt > 0;
  const span = H / 2 / PX_PER_KT + 10;
  const marks: React.ReactNode[] = [];
  for (let v = Math.max(MIN_KT, Math.ceil((ias - span) / 10) * 10); v <= ias + span; v += 10) {
    const y = C - (v - ias) * PX_PER_KT;
    marks.push(<Seg key={`t${v}`} k={k} x1={101} y1={y} x2={119} y2={y} w={4} color={COLORS.white} />);
    if (v % 20 === 0) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={92} y={y} size={34} color={COLORS.white} align="right">
          {String(v)}
        </Txt>
      );
    }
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
        {vmaxKt !== undefined && (
          <Band k={k} C={C} H={H} from={vmaxKt} to={vmaxKt + 400} ias={ias} color={COLORS.red} stripe={COLORS.black} />
        )}
        {vlsKt !== undefined && vAlphaProtKt !== undefined && (
          <Band k={k} C={C} H={H} from={vAlphaProtKt} to={vlsKt} ias={ias} color={COLORS.amber} />
        )}
        {vAlphaProtKt !== undefined && vAlphaMaxKt !== undefined && (
          <Band k={k} C={C} H={H} from={vAlphaMaxKt} to={vAlphaProtKt} ias={ias} color={COLORS.amber} stripe={COLORS.black} />
        )}
        {vAlphaMaxKt !== undefined && <Band k={k} C={C} H={H} from={0} to={vAlphaMaxKt} ias={ias} color={COLORS.red} />}
      </View>

      <Seg k={k} x1={12} y1={Y0} x2={172} y2={Y0} w={5} color={COLORS.tapeEdge} />
      <Seg k={k} x1={12} y1={Y1} x2={172} y2={Y1} w={5} color={COLORS.tapeEdge} />

      {/* Characteristic speeds beside the scale: VFE of the next flaps
          position (amber =), green dot, S and F. */}
      {inView(vfeNextKt) && (
        <>
          <Seg k={k} x1={X1 - 4} y1={yAt(vfeNextKt) - 6} x2={X1 + 18} y2={yAt(vfeNextKt) - 6} w={4} color={COLORS.amber} />
          <Seg k={k} x1={X1 - 4} y1={yAt(vfeNextKt) + 6} x2={X1 + 18} y2={yAt(vfeNextKt) + 6} w={4} color={COLORS.amber} />
        </>
      )}
      {inView(greenDotKt) && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: (X1 + 4) * k,
            top: (yAt(greenDotKt) - 11) * k,
            width: 22 * k,
            height: 22 * k,
            borderRadius: 11 * k,
            borderWidth: 5 * k,
            borderColor: COLORS.green,
          }}
        />
      )}
      {[
        { v: sKt, label: "S" },
        { v: fKt, label: "F" },
      ].map(({ v, label }) =>
        inView(v) ? (
          <React.Fragment key={label}>
            <Seg k={k} x1={X1 - 2} y1={yAt(v)} x2={X1 + 10} y2={yAt(v)} w={4} color={COLORS.green} />
            <Txt k={k} x={X1 + 12} y={yAt(v)} size={30} color={COLORS.green}>
              {label}
            </Txt>
          </React.Fragment>
        ) : null
      )}

      {Math.abs(speedTrendKt) >= TREND_MIN_KT && (
        <>
          <Seg k={k} x1={122} y1={cy} x2={122} y2={trendTip + (trendUp ? 10 : -10)} w={5} color={COLORS.yellow} />
          <FillTri
            k={k}
            x={122 - 10}
            y={trendUp ? trendTip : trendTip - 16}
            w={20}
            h={16}
            dir={trendUp ? "up" : "down"}
            color={COLORS.yellow}
          />
        </>
      )}

      {/* Fixed speed reference: yellow line stubs and index. */}
      <Seg k={k} x1={X0} y1={cy} x2={44} y2={cy} w={6} color={COLORS.yellow} />
      <Seg k={k} x1={110} y1={cy} x2={X1} y2={cy} w={6} color={COLORS.yellow} />
      <FillTri k={k} x={X1} y={cy - 13} w={25} h={26} dir="left" color={COLORS.yellow} />
    </>
  );
}
