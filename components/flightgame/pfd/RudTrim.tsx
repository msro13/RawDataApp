// The A350's RUD TRIM indication with an engine out (the A350's engine
// failure tutorial, p. 4): a small horizontal scale with its middle marked,
// and where the rudder trim is in cyan. Under the speed scale here, left of
// the heading scale, where nothing else shows without the ILS.
import React from "react";

import { Box, Poly, Seg, Txt } from "./prims";
import { COLORS } from "./theme";

const X = 118;
const Y = 872;
const HALF_W = 84;
const H = 22;
const SIZE = 32;
const MARK = 13; // the diamond, from its middle

// `trim`: −1..1 of its full travel, right +.
export default function RudTrim({ k, trim }: { k: number; trim: number }) {
  const x = X + Math.max(-1, Math.min(1, trim)) * (HALF_W - MARK);
  const y = Y + H / 2;
  return (
    <>
      <Txt k={k} x={X} y={Y - SIZE * 0.72} size={SIZE} color={COLORS.white} align="center">
        RUD TRIM
      </Txt>
      <Box k={k} x={X - HALF_W} y={Y} w={2 * HALF_W} h={H} stroke={COLORS.white} sw={4} />
      <Seg k={k} x1={X} y1={Y - 8} x2={X} y2={Y + H + 8} w={4} color={COLORS.white} />
      <Poly
        k={k}
        pts={[
          [x, y - MARK],
          [x + MARK, y],
          [x, y + MARK],
          [x - MARK, y],
        ]}
        w={7}
        color={COLORS.cyan}
      />
    </>
  );
}
