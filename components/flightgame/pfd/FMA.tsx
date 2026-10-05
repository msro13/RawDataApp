// Flight mode annunciator: five columns (thrust, vertical, lateral,
// approach capability, engagement). The game has no autopilot, flight
// directors or autothrust, so only the thrust states it really has appear.
import React from "react";

import { Box, Seg, Txt } from "./prims";
import { COLORS } from "./theme";

type Props = {
  k: number;
  thrustLock: "NONE" | "A.FLOOR" | "TOGA LK";
  thrustLever: number; // 0..1
  leverMct: number;
};

export const FMA_DIVIDERS = [217, 432, 644, 837];
const ROW = [69, 112, 147];
const COL1_X = 108;
const SIZE = 35;

export default function FMA({ k, thrustLock, thrustLever, leverMct }: Props) {
  let col1: React.ReactNode = null;
  if (thrustLock !== "NONE") {
    // A.FLOOR / TOGA LK: green, in an amber box.
    col1 = (
      <>
        <Box k={k} x={COL1_X - 78} y={ROW[0] - 24} w={156} h={48} stroke={COLORS.amber} sw={4} />
        <Txt k={k} x={COL1_X} y={ROW[0]} size={SIZE} color={COLORS.green} align="center">
          {thrustLock}
        </Txt>
      </>
    );
  } else if (thrustLever >= 1 || thrustLever === leverMct) {
    // Thrust levers in a detent without autothrust: MAN TOGA / MAN MCT,
    // white, boxed.
    col1 = (
      <>
        <Box k={k} x={COL1_X - 58} y={ROW[0] - 24} w={116} h={ROW[1] - ROW[0] + 48} stroke={COLORS.white} sw={4} />
        <Txt k={k} x={COL1_X} y={ROW[0]} size={SIZE} color={COLORS.white} align="center">
          MAN
        </Txt>
        <Txt k={k} x={COL1_X} y={ROW[1]} size={SIZE} color={COLORS.white} align="center">
          {thrustLever >= 1 ? "TOGA" : "MCT"}
        </Txt>
      </>
    );
  }

  return (
    <>
      {FMA_DIVIDERS.map((x) => (
        <Seg key={x} k={k} x1={x} y1={35} x2={x} y2={162} w={3} color={COLORS.divider} />
      ))}
      {col1}
    </>
  );
}
