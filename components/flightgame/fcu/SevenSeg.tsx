// The FCU windows' seven-segment digits, as on the user's picture: lit
// segments orange, the unlit ones a faint ghost of an 8. A text of digits,
// "-", "+", " " and a small "o" (V/S's hundreds); a "." lights the point
// before the cell that follows it (".78", "-3.0"). Plain views, in the
// panel's design units (s: pixels a unit).
import React from "react";
import { View } from "react-native";

import { FCU } from "@/components/flightgame/theme";

type Seg = "a" | "b" | "c" | "d" | "e" | "f" | "g";
const DIGITS: Record<string, Seg[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "1": ["b", "c"],
  "2": ["a", "b", "g", "e", "d"],
  "3": ["a", "b", "g", "c", "d"],
  "4": ["f", "g", "b", "c"],
  "5": ["a", "f", "g", "c", "d"],
  "6": ["a", "f", "g", "e", "d", "c"],
  "7": ["a", "b", "c"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
  "-": ["g"],
  "+": ["g"],
  o: ["c", "d", "e", "g"],
  " ": [],
};
const ALL: Seg[] = ["a", "b", "c", "d", "e", "f", "g"];

type Cell = { ch: string; point: boolean };
// The cells of a text: each character one, a "." the point of the next.
export function cellsOf(text: string): Cell[] {
  const cells: Cell[] = [];
  let point = false;
  for (const ch of text) {
    if (ch === ".") {
      point = true;
      continue;
    }
    cells.push({ ch, point });
    point = false;
  }
  return cells;
}

// One segment's rectangle in a cell w × h, its stroke t.
function segRect(seg: Seg, w: number, h: number, t: number) {
  const half = h / 2;
  const vh = half - t * 1.1;
  switch (seg) {
    case "a":
      return { left: t * 0.7, top: 0, width: w - 1.4 * t, height: t };
    case "g":
      return { left: t * 0.7, top: half - t / 2, width: w - 1.4 * t, height: t };
    case "d":
      return { left: t * 0.7, top: h - t, width: w - 1.4 * t, height: t };
    case "f":
      return { left: 0, top: t * 0.6, width: t, height: vh };
    case "b":
      return { left: w - t, top: t * 0.6, width: t, height: vh };
    case "e":
      return { left: 0, top: half + t * 0.5, width: t, height: vh };
    case "c":
      return { left: w - t, top: half + t * 0.5, width: t, height: vh };
  }
}

function Digit({ s, cell, w, h, color }: { s: number; cell: Cell; w: number; h: number; color: string }) {
  const t = w * 0.16;
  const lit = DIGITS[cell.ch] ?? [];
  return (
    <View style={{ width: w * s, height: h * s }}>
      {ALL.map((seg) => {
        const on = lit.includes(seg);
        const r = segRect(seg, w, h, t);
        return (
          <View
            key={seg}
            style={{
              position: "absolute",
              left: r.left * s,
              top: r.top * s,
              width: r.width * s,
              height: r.height * s,
              borderRadius: (t / 2) * s,
              backgroundColor: color,
              opacity: on ? 1 : FCU.unlit,
            }}
          />
        );
      })}
      {cell.ch === "+" && (
        <View
          style={{
            position: "absolute",
            left: (w / 2 - t / 2) * s,
            top: (h / 2 - h * 0.22) * s,
            width: t * s,
            height: h * 0.44 * s,
            borderRadius: (t / 2) * s,
            backgroundColor: color,
          }}
        />
      )}
      <View
        style={{
          position: "absolute",
          left: -t * 1.6 * s,
          top: (h - t) * s,
          width: t * s,
          height: t * s,
          borderRadius: (t / 2) * s,
          backgroundColor: color,
          opacity: cell.point ? 1 : FCU.unlit,
        }}
      />
    </View>
  );
}

// The text's cells left to right from (x, y), each w × h with gap between.
export default function SevenSeg({
  s,
  x,
  y,
  text,
  w,
  h,
  gap,
  color = FCU.digit,
}: {
  s: number;
  x: number;
  y: number;
  text: string;
  w: number;
  h: number;
  gap: number;
  color?: string;
}) {
  const cells = cellsOf(text);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x * s, top: y * s, flexDirection: "row", gap: gap * s }}>
      {cells.map((cell, i) => (
        <Digit key={i} s={s} cell={cell} w={w} h={h} color={color} />
      ))}
    </View>
  );
}
