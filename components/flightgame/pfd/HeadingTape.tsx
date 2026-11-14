// Airbus heading scale under the attitude sphere: tens of degrees, a yellow
// fixed reference above it, the green track diamond (off the reference by
// the drift), the magenta ILS course when it is in view, and the blue
// selected heading or track index (its value at the scale's end when it is
// out of view: over the end, or beside it where the localizer scale sits
// close above the heading scale, `selBeside`).
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { MOVING, type PfdLiveValue, snap, unwrapDeg } from "./live";
import { Poly, Seg, Txt } from "./prims";
import { COLORS, CX, HDG_PX_PER_DEG } from "./theme";

// The scale and the track diamond move with `live`; the values here only
// choose what is drawn.
type Props = {
  k: number;
  live: PfdLiveValue;
  headingDeg: number;
  ilsCourseDeg?: number;
  selTrackDeg?: number; // FCU selected heading or track
  // Its value, when off the scale, beside the scale's end instead of over
  // it: over it is where the localizer scale's outer dots are when that
  // scale is raised (LsScales; 14 Nov 2026: the value lay on a dot).
  selBeside?: boolean;
};

const X0 = 232;
const X1 = 665;
const Y0 = 875;
export const HDG_Y0 = Y0; // the scale's top, for what sits above it
const Y1 = 952;
const W = X1 - X0;
const H = Y1 - Y0;
const C = CX - X0;

const wrap360 = (d: number) => ((d % 360) + 360) % 360;
const delta = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

// The scale on the strip (see live.ts), drawn around `base` (a multiple of
// 10°) at x growing with the heading, with the ILS course.
const Strip = React.memo(function Strip({ k, base, ilsCourseDeg }: { k: number; base: number; ilsCourseDeg?: number }) {
  const span = W / 2 / HDG_PX_PER_DEG + 10;
  const marks: React.ReactNode[] = [];
  for (let v = Math.ceil((base - span) / 5) * 5; v <= base + span; v += 5) {
    const x = C + v * HDG_PX_PER_DEG;
    const major = v % 10 === 0;
    marks.push(<Seg key={`t${v}`} k={k} x1={x} y1={0} x2={x} y2={major ? 15 : 9} w={4} color={COLORS.white} />);
    if (major) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={x} y={50} size={34} color={COLORS.white} align="center">
          {String(wrap360(v) / 10)}
        </Txt>
      );
    }
  }

  if (ilsCourseDeg !== undefined) {
    const x = C + unwrapDeg(ilsCourseDeg, base) * HDG_PX_PER_DEG;
    marks.push(<Seg key="ils" k={k} x1={x} y1={0} x2={x} y2={H} w={5} color={COLORS.magenta} />);
  }
  return <>{marks}</>;
});

// Where the selected heading or track shows: on the scale, or its value
// at the end it is off.
type SelSide = "on" | "left" | "right";

// Redrawn only when the strip needs drawing around another heading or the
// selected heading or track moves.
export default function HeadingTape({ headingDeg, selTrackDeg, ...rest }: Props) {
  let selSide: SelSide | undefined;
  if (selTrackDeg !== undefined) {
    const off = delta(selTrackDeg, headingDeg) * HDG_PX_PER_DEG;
    const x = CX + off;
    selSide = x > X0 + 12 && x < X1 - 12 ? "on" : off < 0 ? "left" : "right";
  }
  return <Tape {...rest} base={snap(headingDeg, 10)} selTrackDeg={selTrackDeg} selSide={selSide} />;
}

const Tape = React.memo(function Tape({
  k,
  live,
  base,
  ilsCourseDeg,
  selTrackDeg,
  selSide,
  selBeside,
}: Omit<Props, "headingDeg"> & { base: number; selSide?: SelSide }) {
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: -unwrapDeg(live.get().headingDeg, base) * HDG_PX_PER_DEG * k }],
  }));
  // The track diamond, off the reference by the drift, kept on the scale.
  const track = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.max(-(C - 12), Math.min(W - C - 12, live.get().driftDeg * HDG_PX_PER_DEG)) * k }],
  }));

  // The selected heading or track: a blue triangle on the scale's top edge,
  // or its value at the end it is off.
  let selected: React.ReactNode = null;
  if (selTrackDeg !== undefined) {
    if (selSide === "on") {
      // On the strip, sliding with the scale.
      const sx = C + unwrapDeg(selTrackDeg, base) * HDG_PX_PER_DEG;
      selected = (
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: X0 * k, top: (Y0 - 20) * k, width: W * k, height: 26 * k, overflow: "hidden" }}
        >
          <Animated.View style={[MOVING, { position: "absolute", left: 0, top: -(Y0 - 20) * k, width: W * k, height: Y0 * k }, slide]}>
            <Poly
              k={k}
              pts={[
                [sx - 11, Y0 - 16],
                [sx + 11, Y0 - 16],
                [sx, Y0 + 2],
              ]}
              w={4}
              color={COLORS.cyan}
            />
          </Animated.View>
        </View>
      );
    } else {
      const label = String(Math.round(wrap360(selTrackDeg)) % 360).padStart(3, "0");
      const left = selSide === "left";
      // Beside the scale: between it and the speed scale's foot (left) or
      // the QNH (right), a little smaller to fit.
      selected = selBeside ? (
        <Txt k={k} x={left ? X0 - 8 : X1 + 8} y={Y0 + 30} size={26} color={COLORS.cyan} align={left ? "right" : "left"}>
          {label}
        </Txt>
      ) : (
        <Txt k={k} x={left ? X0 + 40 : X1 - 40} y={Y0 - 20} size={30} color={COLORS.cyan} align="center">
          {label}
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
          borderWidth: 3 * k,
          borderColor: COLORS.tapeEdge,
          overflow: "hidden",
        }}
      >
        <Animated.View style={[MOVING, { position: "absolute", left: 0, top: 0, width: W * k, height: H * k }, slide]}>
          <Strip k={k} base={base} ilsCourseDeg={ilsCourseDeg} />
        </Animated.View>
      </View>

      {/* Track over the ground. */}
      <Animated.View pointerEvents="none" style={[MOVING, { position: "absolute", left: 0, top: 0, width: 1000 * k, height: Y1 * k }, track]}>
        <Poly
          k={k}
          pts={[
            [CX, Y0 + 3],
            [CX + 8, Y0 + 13],
            [CX, Y0 + 23],
            [CX - 8, Y0 + 13],
          ]}
          w={3.5}
          color={COLORS.green}
        />
      </Animated.View>
      <Seg k={k} x1={CX} y1={846} x2={CX} y2={Y0 + 9} w={7} color={COLORS.yellow} />
      {selected}
    </>
  );
});
