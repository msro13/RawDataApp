// Flight mode annunciator: five columns (thrust, vertical, lateral,
// approach capability, engagement). With the autoflight's FMA: active
// modes green, armed modes blue, MAN thrust white in a white box, a newly
// engaged mode boxed white for 10 s, and AP / FD / A/THR in the last column
// (A/THR blue while armed). Without it, only the thrust states the flight
// model has: A.FLOOR, TOGA LK, and the levers in TOGA or MCT.
import React from "react";

import type { Fma } from "@/sim/autoflight/fma";

import { Box, sameProps, Seg, Txt } from "./prims";
import { COLORS } from "./theme";

// Which columns show a new mode (boxed for 10 s).
export type FmaBoxes = { thrust: boolean; vertical: boolean; lateral: boolean };

type Props = {
  k: number;
  thrustLock: "NONE" | "A.FLOOR" | "TOGA LK";
  thrustLever: number; // 0..1
  leverMct: number;
  fma?: Fma;
  boxed?: FmaBoxes;
  flashOn?: boolean; // the phase of flashing messages (LVR CLB)
};

export const FMA_DIVIDERS = [217, 432, 644, 837];
const ROW = [69, 112, 147];
const COL_X = [108, 324, 538, 740, 918];
const SIZE = 35;
const CHAR_W = 0.635 * SIZE;

// A mode name in a column, boxed when it is new.
function Mode({ k, x, row, text, color, boxed }: { k: number; x: number; row: number; text: string; color: string; boxed?: boolean }) {
  if (!text) return null;
  const w = text.length * CHAR_W + 18;
  return (
    <>
      {boxed && <Box k={k} x={x - w / 2} y={ROW[row] - 24} w={w} h={48} stroke={COLORS.white} sw={3} />}
      <Txt k={k} x={x} y={ROW[row]} size={SIZE} color={color} align="center">
        {text}
      </Txt>
    </>
  );
}

function ThrustColumn({ k, thrust, lock, boxed, message }: { k: number; thrust: string[]; lock: boolean; boxed?: boolean; message?: string }) {
  const x = COL_X[0];
  if (lock) {
    // A.FLOOR / TOGA LK: green, in an amber box.
    return (
      <>
        <Box k={k} x={x - 78} y={ROW[0] - 24} w={156} h={48} stroke={COLORS.amber} sw={4} />
        <Txt k={k} x={x} y={ROW[0]} size={SIZE} color={COLORS.green} align="center">
          {thrust[0]}
        </Txt>
      </>
    );
  }
  if (thrust[0] === "MAN") {
    // Manual thrust with the A/THR armed: MAN TOGA / MCT / FLX, white,
    // boxed; LVR CLB flashes under it at the thrust reduction altitude.
    const w = Math.max(116, Math.max(...thrust.map((t) => t.length)) * CHAR_W + 22);
    return (
      <>
        <Box k={k} x={x - w / 2} y={ROW[0] - 24} w={w} h={ROW[1] - ROW[0] + 48} stroke={COLORS.white} sw={4} />
        {thrust.map((t, i) => (
          <Txt key={t} k={k} x={x} y={ROW[i]} size={SIZE} color={COLORS.white} align="center">
            {t}
          </Txt>
        ))}
        {message && <Mode k={k} x={x} row={2} text={message} color={COLORS.white} />}
      </>
    );
  }
  return (
    <>
      <Mode k={k} x={x} row={0} text={thrust[0] ?? ""} color={COLORS.green} boxed={boxed} />
      {message && <Mode k={k} x={x} row={2} text={message} color={COLORS.white} />}
    </>
  );
}

function FMA({ k, thrustLock, thrustLever, leverMct, fma, boxed, flashOn = true }: Props) {
  let content: React.ReactNode;
  if (fma) {
    content = (
      <>
        <ThrustColumn
          k={k}
          thrust={fma.thrust}
          lock={fma.thrust[0] === "A.FLOOR" || fma.thrust[0] === "TOGA LK"}
          boxed={boxed?.thrust}
          message={fma.thrustMessage && flashOn ? fma.thrustMessage : undefined}
        />
        <Mode k={k} x={COL_X[1]} row={0} text={fma.vertical} color={COLORS.green} boxed={boxed?.vertical} />
        <Mode k={k} x={COL_X[1]} row={1} text={fma.verticalArmed.join(" ")} color={COLORS.cyan} />
        <Mode k={k} x={COL_X[2]} row={0} text={fma.lateral} color={COLORS.green} boxed={boxed?.lateral} />
        <Mode k={k} x={COL_X[2]} row={1} text={fma.lateralArmed.join(" ")} color={COLORS.cyan} />
        <Mode k={k} x={COL_X[4]} row={0} text={fma.ap} color={COLORS.white} />
        <Mode k={k} x={COL_X[4]} row={1} text={fma.fd} color={COLORS.white} />
        <Mode k={k} x={COL_X[4]} row={2} text={fma.athr} color={fma.athrActive ? COLORS.white : COLORS.cyan} />
      </>
    );
  } else if (thrustLock !== "NONE") {
    content = <ThrustColumn k={k} thrust={[thrustLock]} lock />;
  } else if (thrustLever >= 1 || thrustLever === leverMct) {
    // Thrust levers in a detent: MAN TOGA / MAN MCT.
    content = <ThrustColumn k={k} thrust={["MAN", thrustLever >= 1 ? "TOGA" : "MCT"]} lock={false} />;
  }

  return (
    <>
      {FMA_DIVIDERS.map((x) => (
        <Seg key={x} k={k} x1={x} y1={35} x2={x} y2={162} w={3} color={COLORS.divider} />
      ))}
      {content}
    </>
  );
}

// Redrawn only when a mode or message changes.
export default React.memo(FMA, sameProps);
