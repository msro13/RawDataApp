// Airbus speed scale: a grey tape that moves behind a fixed yellow
// reference. There is no digital speed readout, as on the aircraft. The
// characteristic speed bands are drawn on the right edge of the tape, the
// speed target beside it.
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { MOVING, type PfdLiveValue, snap } from "./live";
import { FillTri, Poly, Seg, Txt } from "./prims";
import { COLORS, CY } from "./theme";

type Props = {
  k: number;
  live: PfdLiveValue; // the tape moves with its airspeed
  iasKt: number; // what is drawn around
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  // Alternate law: the stall warning's speed, the top of a red and black
  // barber pole in place of α-prot's and α-max's strips.
  vswKt?: number;
  vmaxKt?: number;
  greenDotKt?: number;
  sKt?: number;
  fKt?: number;
  vfeNextKt?: number;
  speedTrendKt?: number;
  // The speed target (the A/THR's and the FD's): managed (magenta) or
  // selected on the FCU (cyan).
  targetKt?: number;
  targetManaged?: boolean;
  // The take-off's V1 ("1") and VR (a ring), cyan beside the scale.
  v1Kt?: number;
  vrKt?: number;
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
// The speeds beside the scale show this far inside its ends.
const MARGIN = 8;
// The speed target triangle: its tip on the scale's edge, over the yellow
// index when on speed.
const TARGET_X = X1 + 2;
const TARGET_W = 26;
const TARGET_H = 30;

const W = X1 - X0;

// A speed band on the strip (see live.ts), cut to the part drawn, lo to hi
// (strip y).
function Band({
  k,
  from,
  to,
  color,
  stripe,
  C,
  lo,
  hi,
}: {
  k: number;
  from: number;
  to: number;
  color: string;
  stripe?: string;
  C: number; // 0 kt in strip coordinates
  lo: number;
  hi: number;
}) {
  const yOf = (v: number) => C - v * PX_PER_KT;
  const top = Math.max(lo, Math.min(yOf(from), yOf(to)));
  const bottom = Math.min(hi, Math.max(yOf(from), yOf(to)));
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

// The strip's graduations, drawn around `base` (a multiple of 10 kt) for
// `span` kt either side. C: 0 kt in strip coordinates.
const Strip = React.memo(function Strip({ k, base, span, C }: { k: number; base: number; span: number; C: number }) {
  const marks: React.ReactNode[] = [];
  for (let v = Math.max(MIN_KT, Math.ceil((base - span) / 10) * 10); v <= base + span; v += 10) {
    const y = C - v * PX_PER_KT;
    marks.push(<Seg key={`t${v}`} k={k} x1={101} y1={y} x2={119} y2={y} w={4} color={COLORS.white} />);
    if (v % 20 === 0) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={92} y={y} size={34} color={COLORS.white} align="right">
          {String(v)}
        </Txt>
      );
    }
  }
  return <>{marks}</>;
});

// The speed bands on the strip, as much of them as the graduations.
const Bands = React.memo(function Bands({
  k,
  base,
  span,
  C,
  vlsKt,
  vAlphaProtKt,
  vAlphaMaxKt,
  vswKt,
  vmaxKt,
}: {
  k: number;
  base: number;
  span: number;
  C: number;
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  vswKt?: number;
  vmaxKt?: number;
}) {
  const band = { k, C, lo: C - (base + span) * PX_PER_KT, hi: C - (base - span) * PX_PER_KT };
  if (vswKt !== undefined) {
    // Alternate law: VLS's amber strip down to VSW, the red and black
    // barber pole below it (general A320 knowledge).
    return (
      <>
        {vmaxKt !== undefined && <Band {...band} from={vmaxKt} to={vmaxKt + 400} color={COLORS.red} stripe={COLORS.black} />}
        {vlsKt !== undefined && vlsKt > vswKt && <Band {...band} from={vswKt} to={vlsKt} color={COLORS.amber} />}
        <Band {...band} from={0} to={vswKt} color={COLORS.red} stripe={COLORS.black} />
      </>
    );
  }
  return (
    <>
      {vmaxKt !== undefined && <Band {...band} from={vmaxKt} to={vmaxKt + 400} color={COLORS.red} stripe={COLORS.black} />}
      {vlsKt !== undefined && vAlphaProtKt !== undefined && (
        <Band {...band} from={vAlphaProtKt} to={vlsKt} color={COLORS.amber} />
      )}
      {vAlphaProtKt !== undefined && vAlphaMaxKt !== undefined && (
        <Band {...band} from={vAlphaMaxKt} to={vAlphaProtKt} color={COLORS.amber} stripe={COLORS.black} />
      )}
      {vAlphaMaxKt !== undefined && <Band {...band} from={0} to={vAlphaMaxKt} color={COLORS.red} />}
    </>
  );
});

// A band's end to a quarter knot (under a pixel), so the bands are not
// redrawn for every flicker of VLS in turbulence.
const fine = (kt: number | undefined) => (kt === undefined ? undefined : snap(kt, 0.25));

// Speed trend shown from 2 kt in 10 s, as on the aircraft.
const TREND_MIN_KT = 2;

// The tape, redrawn only when what it shows changes (the strip around
// another speed, a characteristic speed); the speed trend apart.
export default function SpeedTape({ iasKt, speedTrendKt = 0, targetKt, targetManaged = true, ...rest }: Props) {
  const { k, live, cy = CY, y0: Y0 = 253, y1: Y1 = 765 } = rest;
  // Off the scale, the target's value shows above or below it.
  const targetY = targetKt === undefined ? 0 : cy - (targetKt - iasKt) * PX_PER_KT;
  const off = targetY < Y0 + MARGIN ? "above" : targetY > Y1 - MARGIN ? "below" : null;
  // Speed trend arrow from the reference line to the speed in 10 s.
  const trendTip = Math.max(Y0 + 4, Math.min(Y1 - 4, cy - speedTrendKt * PX_PER_KT));
  const trendUp = speedTrendKt > 0;
  return (
    <>
      <Tape {...rest} base={snap(Math.max(0, iasKt), 10)} />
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
      {targetKt !== undefined && (
        <SpeedTarget k={k} live={live} kt={fine(targetKt)!} managed={targetManaged} off={off} cy={cy} y0={Y0} y1={Y1} />
      )}
    </>
  );
}

// The speed target (FCOM DSC-31, PFD speed scale; PRO-SUP-10 p.802): an
// open triangle on the scale's right edge pointing at the target speed,
// magenta when managed (in approach the ground speed mini's VAPP TARGET)
// and cyan when selected; it slides with the tape. Off the scale its value
// shows above or below it in the same colour.
const SpeedTarget = React.memo(function SpeedTarget({
  k,
  live,
  kt,
  managed,
  off,
  cy,
  y0: Y0,
  y1: Y1,
}: {
  k: number;
  live: PfdLiveValue;
  kt: number;
  managed: boolean;
  off: "above" | "below" | null;
  cy: number;
  y0: number;
  y1: number;
}) {
  const color = managed ? COLORS.magenta : COLORS.cyan;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, live.get().iasKt) * PX_PER_KT * k }],
  }));
  if (off) {
    return (
      // Close to the scale's end: on a phone the DME distance sits just
      // under it.
      <Txt k={k} x={(X0 + X1) / 2} y={off === "above" ? Y0 - 18 : Y1 + 17} size={28} color={color} align="center">
        {String(Math.round(kt))}
      </Txt>
    );
  }
  const y = cy - kt * PX_PER_KT;
  const top = Y0 + MARGIN;
  const width = TARGET_X + TARGET_W + 6;
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", left: 0, top: top * k, width: width * k, height: (Y1 - MARGIN - top) * k, overflow: "hidden" }}
    >
      <Animated.View style={[MOVING, { position: "absolute", left: 0, top: -top * k, width: width * k, height: 1000 * k }, slide]}>
        <Poly
          k={k}
          pts={[
            [TARGET_X, y],
            [TARGET_X + TARGET_W, y - TARGET_H / 2],
            [TARGET_X + TARGET_W, y + TARGET_H / 2],
          ]}
          w={4}
          color={color}
        />
      </Animated.View>
    </View>
  );
});

// Green dot, and the take-off's VR: a ring beside the scale.
function Ring({ k, y, color }: { k: number; y: number; color: string }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: (X1 + 4) * k,
        top: (y - 11) * k,
        width: 22 * k,
        height: 22 * k,
        borderRadius: 11 * k,
        borderWidth: 5 * k,
        borderColor: color,
      }}
    />
  );
}

const Tape = React.memo(function Tape({
  k,
  live,
  base,
  vlsKt,
  vAlphaProtKt,
  vAlphaMaxKt,
  vswKt,
  vmaxKt,
  greenDotKt,
  sKt,
  fKt,
  vfeNextKt,
  v1Kt,
  vrKt,
  cy = CY,
  y0: Y0 = 253,
  y1: Y1 = 765,
}: Omit<Props, "iasKt" | "speedTrendKt"> & { base: number }) {
  const H = Y1 - Y0;
  const C = cy - Y0; // reference line in tape coordinates
  // The strip slides with the airspeed: at 0 kt in place.
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, live.get().iasKt) * PX_PER_KT * k }],
  }));
  // Screen y of a speed at 0 kt; the speeds beside the scale show on the
  // visible part of the tape only.
  const yAt = (v: number) => cy - v * PX_PER_KT;
  const span = H / 2 / PX_PER_KT + 20;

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
          <Bands
            k={k}
            base={base}
            span={span}
            C={C}
            vlsKt={fine(vlsKt)}
            vAlphaProtKt={fine(vAlphaProtKt)}
            vAlphaMaxKt={fine(vAlphaMaxKt)}
            vswKt={fine(vswKt)}
            vmaxKt={fine(vmaxKt)}
          />
        </Animated.View>
      </View>

      <Seg k={k} x1={12} y1={Y0} x2={172} y2={Y0} w={5} color={COLORS.tapeEdge} />
      <Seg k={k} x1={12} y1={Y1} x2={172} y2={Y1} w={5} color={COLORS.tapeEdge} />

      {/* Characteristic speeds beside the scale: VFE of the next flaps
          position (amber =), green dot, S and F. They slide with the tape,
          seen along the tape only. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          top: (Y0 + MARGIN) * k,
          width: (X1 + 60) * k,
          height: (H - 2 * MARGIN) * k,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[MOVING, { position: "absolute", left: 0, top: -(Y0 + MARGIN) * k, width: (X1 + 60) * k, height: 1000 * k }, slide]}
        >
          {vfeNextKt !== undefined && (
            <>
              <Seg k={k} x1={X1 - 4} y1={yAt(vfeNextKt) - 6} x2={X1 + 18} y2={yAt(vfeNextKt) - 6} w={4} color={COLORS.amber} />
              <Seg k={k} x1={X1 - 4} y1={yAt(vfeNextKt) + 6} x2={X1 + 18} y2={yAt(vfeNextKt) + 6} w={4} color={COLORS.amber} />
            </>
          )}
          {v1Kt !== undefined && (
            <Txt k={k} x={X1 + 8} y={yAt(v1Kt)} size={32} color={COLORS.cyan}>
              1
            </Txt>
          )}
          {vrKt !== undefined && <Ring k={k} y={yAt(vrKt)} color={COLORS.cyan} />}
          {greenDotKt !== undefined && <Ring k={k} y={yAt(greenDotKt)} color={COLORS.green} />}
          {[
            { v: sKt, label: "S" },
            { v: fKt, label: "F" },
          ].map(({ v, label }) =>
            v !== undefined ? (
              <React.Fragment key={label}>
                <Seg k={k} x1={X1 - 2} y1={yAt(v)} x2={X1 + 10} y2={yAt(v)} w={4} color={COLORS.green} />
                <Txt k={k} x={X1 + 12} y={yAt(v)} size={30} color={COLORS.green}>
                  {label}
                </Txt>
              </React.Fragment>
            ) : null
          )}
        </Animated.View>
      </View>
    </>
  );
});
