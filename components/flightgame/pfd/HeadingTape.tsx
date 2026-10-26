// Airbus heading scale under the attitude sphere: tens of degrees, a yellow
// fixed reference above it, the green track diamond (off the reference by
// the drift) and the magenta ILS course when it is in view.
import React from "react";
import { View } from "react-native";

import { Poly, Seg, Txt } from "./prims";
import { COLORS, CX, HDG_PX_PER_DEG } from "./theme";

type Props = {
  k: number;
  headingDeg: number;
  trackDeg?: number; // over the ground; the heading if absent
  ilsCourseDeg?: number;
};

const X0 = 232;
const X1 = 665;
const Y0 = 875;
const Y1 = 952;
const W = X1 - X0;
const H = Y1 - Y0;
const C = CX - X0;

const wrap360 = (d: number) => ((d % 360) + 360) % 360;
const delta = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

export default function HeadingTape({ k, headingDeg, trackDeg, ilsCourseDeg }: Props) {
  const hdg = wrap360(headingDeg);
  const span = W / 2 / HDG_PX_PER_DEG + 5;
  const marks: React.ReactNode[] = [];
  for (let v = Math.ceil((hdg - span) / 5) * 5; v <= hdg + span; v += 5) {
    const x = C + (v - hdg) * HDG_PX_PER_DEG;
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

  const courseOff = ilsCourseDeg !== undefined ? delta(ilsCourseDeg, hdg) : undefined;
  const courseX = courseOff !== undefined ? C + courseOff * HDG_PX_PER_DEG : undefined;
  // The track diamond, kept on the scale.
  const trackX =
    CX + Math.max(-(C - 12), Math.min(W - C - 12, (trackDeg !== undefined ? delta(trackDeg, hdg) : 0) * HDG_PX_PER_DEG));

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
        {marks}
        {courseX !== undefined && courseX > 4 && courseX < W - 4 && (
          <Seg k={k} x1={courseX} y1={0} x2={courseX} y2={H} w={5} color={COLORS.magenta} />
        )}
      </View>

      {/* Track over the ground. */}
      <Poly
        k={k}
        pts={[
          [trackX, Y0 + 3],
          [trackX + 8, Y0 + 13],
          [trackX, Y0 + 23],
          [trackX - 8, Y0 + 13],
        ]}
        w={3.5}
        color={COLORS.green}
      />
      <Seg k={k} x1={CX} y1={846} x2={CX} y2={Y0 + 9} w={7} color={COLORS.yellow} />
    </>
  );
}
