// Flight mode annunciator: five columns (thrust, vertical, lateral,
// approach capability with the minimum under it, engagement). With the autoflight's FMA: active
// modes green, armed modes blue, MAN thrust white in a white box, a newly
// engaged mode boxed white for 10 s, and AP / FD / A/THR in the last column
// (A/THR blue while armed). Without it, only the thrust states the flight
// model has: A.FLOOR, TOGA LK, and the levers in TOGA or MCT.
//
// Two layouts: the aircraft's, across the top of the display; and a compact
// one (decided 11 Nov 2026, the user: smaller, with less empty room), the
// same three rows in a strip just above the attitude's bank scale, where the
// game's windshield comes down over the top of the display (PFD_SILL in
// PFD.tsx). On a raw-data approach the FMA is blank, so its room is better
// the view's.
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
  compact?: boolean;
};

// Where it is drawn: the dividers between the columns (x) and their ends
// (y), the columns' centres, the three rows, and the text's size.
type Layout = { dividers: number[]; y0: number; y1: number; colX: number[]; row: number[]; size: number };

export const FMA_DIVIDERS = [217, 432, 644, 837];
const FULL: Layout = { dividers: FMA_DIVIDERS, y0: 35, y1: 162, colX: [108, 324, 538, 740, 918], row: [69, 112, 147], size: 35 };
// Five columns of 140 between x 150 and 850 (seven letters, as THR CLB, fit
// one), the rows 29 apart.
export const FMA_COMPACT_TOP = 114;
export const FMA_COMPACT_BOTTOM = 204;
const COMPACT: Layout = {
  dividers: [290, 430, 570, 710],
  y0: FMA_COMPACT_TOP,
  y1: FMA_COMPACT_BOTTOM,
  colX: [220, 360, 500, 640, 780],
  row: [133, 162, 190],
  size: 27,
};

// A mode name in a column, boxed when it is new.
function Mode({ k, l, x, row, text, color, boxed }: { k: number; l: Layout; x: number; row: number; text: string; color: string; boxed?: boolean }) {
  if (!text) return null;
  const s = l.size / 35; // the boxes' margins, as the text
  const w = text.length * 0.635 * l.size + 18 * s;
  return (
    <>
      {boxed && <Box k={k} x={x - w / 2} y={l.row[row] - 24 * s} w={w} h={48 * s} stroke={COLORS.white} sw={3} />}
      <Txt k={k} x={x} y={l.row[row]} size={l.size} color={color} align="center">
        {text}
      </Txt>
    </>
  );
}

function ThrustColumn({
  k,
  l,
  thrust,
  lock,
  boxed,
  message,
  flashOn = true,
}: {
  k: number;
  l: Layout;
  thrust: string[];
  lock: boolean;
  boxed?: boolean;
  message?: string;
  flashOn?: boolean;
}) {
  const x = l.colX[0];
  const s = l.size / 35;
  const charW = 0.635 * l.size;
  if (thrust[0] === "THR LK") {
    // The A/THR lost with the levers in CL (UNRELIABLE SPEED): the thrust
    // locked, THR LK flashing amber until the levers move (general A320
    // knowledge).
    return flashOn ? <Mode k={k} l={l} x={x} row={0} text="THR LK" color={COLORS.amber} /> : null;
  }
  if (lock) {
    // A.FLOOR / TOGA LK: green, in a flashing amber box (general A320
    // knowledge).
    return (
      <>
        {flashOn && <Box k={k} x={x - 78 * s} y={l.row[0] - 24 * s} w={156 * s} h={48 * s} stroke={COLORS.amber} sw={4} />}
        <Txt k={k} x={x} y={l.row[0]} size={l.size} color={COLORS.green} align="center">
          {thrust[0]}
        </Txt>
      </>
    );
  }
  if (thrust[0] === "MAN") {
    // Manual thrust with the A/THR armed: MAN TOGA / MCT / FLX, white,
    // boxed; LVR CLB flashes under it at the thrust reduction altitude.
    const w = Math.max(116 * s, Math.max(...thrust.map((t) => t.length)) * charW + 22 * s);
    const pad = (message ? 20 : 24) * s; // closer, clear of the message under it
    return (
      <>
        <Box k={k} x={x - w / 2} y={l.row[0] - pad} w={w} h={l.row[1] - l.row[0] + 2 * pad} stroke={COLORS.white} sw={4} />
        {thrust.map((t, i) => (
          <Txt key={t} k={k} x={x} y={l.row[i]} size={l.size} color={COLORS.white} align="center">
            {t}
          </Txt>
        ))}
        {message && (
          <Txt k={k} x={x} y={l.row[2] + 4 * s} size={l.size} color={COLORS.white} align="center">
            {message}
          </Txt>
        )}
      </>
    );
  }
  return (
    <>
      <Mode k={k} l={l} x={x} row={0} text={thrust[0] ?? ""} color={COLORS.green} boxed={boxed} />
      {message && <Mode k={k} l={l} x={x} row={2} text={message} color={COLORS.white} />}
    </>
  );
}

// The approach's minimum in the fourth column's third row: "BARO" or
// "RADIO" in white, its value in cyan (FCOM PRO-SUP-34 p.905).
function Minimum({ k, l, label, value }: { k: number; l: Layout; label: string; value: string }) {
  const charW = 0.635 * l.size;
  const x0 = l.colX[3] - ((label.length + 1 + value.length) * charW) / 2;
  return (
    <>
      <Txt k={k} x={x0} y={l.row[2]} size={l.size} color={COLORS.white}>
        {label}
      </Txt>
      <Txt k={k} x={x0 + (label.length + 1) * charW} y={l.row[2]} size={l.size} color={COLORS.cyan}>
        {value}
      </Txt>
    </>
  );
}

function FMA({ k, thrustLock, thrustLever, leverMct, fma, boxed, flashOn = true, compact = false }: Props) {
  const l = compact ? COMPACT : FULL;
  let content: React.ReactNode;
  if (fma) {
    content = (
      <>
        <ThrustColumn
          k={k}
          l={l}
          thrust={fma.thrust}
          lock={fma.thrust[0] === "A.FLOOR" || fma.thrust[0] === "TOGA LK"}
          boxed={boxed?.thrust}
          message={fma.thrustMessage && flashOn ? fma.thrustMessage : undefined}
          flashOn={flashOn}
        />
        <Mode k={k} l={l} x={l.colX[1]} row={0} text={fma.vertical} color={COLORS.green} boxed={boxed?.vertical} />
        <Mode k={k} l={l} x={l.colX[1]} row={1} text={fma.verticalArmed.join(" ")} color={COLORS.cyan} />
        <Mode k={k} l={l} x={l.colX[2]} row={0} text={fma.lateral} color={COLORS.green} boxed={boxed?.lateral} />
        <Mode k={k} l={l} x={l.colX[2]} row={1} text={fma.lateralArmed.join(" ")} color={COLORS.cyan} />
        {fma.common && (
          <Mode k={k} l={l} x={(l.colX[1] + l.colX[2]) / 2} row={0} text={fma.common} color={COLORS.green} boxed={boxed?.vertical} />
        )}
        {fma.capability.map((line, i) => (
          <Mode key={line} k={k} l={l} x={l.colX[3]} row={i} text={line} color={COLORS.white} />
        ))}
        {fma.minimum && <Minimum k={k} l={l} label={fma.minimum.label} value={fma.minimum.value} />}
        <Mode k={k} l={l} x={l.colX[4]} row={0} text={fma.ap} color={COLORS.white} />
        <Mode k={k} l={l} x={l.colX[4]} row={1} text={fma.fd} color={COLORS.white} />
        <Mode k={k} l={l} x={l.colX[4]} row={2} text={fma.athr} color={fma.athrActive ? COLORS.white : COLORS.cyan} />
      </>
    );
  } else if (thrustLock !== "NONE") {
    content = <ThrustColumn k={k} l={l} thrust={[thrustLock]} lock flashOn={flashOn} />;
  } else if (thrustLever >= 1 || thrustLever === leverMct) {
    // Thrust levers in a detent: MAN TOGA / MAN MCT.
    content = <ThrustColumn k={k} l={l} thrust={["MAN", thrustLever >= 1 ? "TOGA" : "MCT"]} lock={false} />;
  }

  return (
    <>
      {l.dividers.map((x, i) =>
        // LAND, FLARE and ROLL OUT span the vertical and lateral columns: the
        // divider between them goes for their row.
        i === 1 && fma?.common ? (
          <Seg key={x} k={k} x1={x} y1={(l.row[0] + l.row[1]) / 2} x2={x} y2={l.y1} w={3} color={COLORS.divider} />
        ) : (
          <Seg key={x} k={k} x1={x} y1={l.y0} x2={x} y2={l.y1} w={3} color={COLORS.divider} />
        )
      )}
      {content}
    </>
  );
}

// Redrawn only when a mode or message changes.
export default React.memo(FMA, sameProps);
