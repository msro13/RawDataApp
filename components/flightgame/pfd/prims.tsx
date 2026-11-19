// Drawing helpers for the PFD. Coordinates are design units (see theme.ts);
// `k` converts them to screen pixels. Plain views only, so the PFD needs no
// native graphics library and ships as an over-the-air update.
import React from "react";
import { Text, View } from "react-native";

import { LINE_EM, PFD_FONT, PFD_FONT_BOLD } from "./theme";

type SegProps = {
  k: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w?: number;
  color: string;
};

// Whether a memoised display can skip a redraw: the same props, objects
// compared by their contents (the game builds new ones on every refresh).
// For props of plain values and plain objects only.
export function sameProps<T extends object>(a: T, b: T): boolean {
  const keys = Object.keys(a) as (keyof T)[];
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => {
    const x = a[key];
    const y = b[key];
    return x === y || (typeof x === "object" && typeof y === "object" && JSON.stringify(x) === JSON.stringify(y));
  });
}

// A straight line of thickness w between two points.
export function Seg({ k, x1, y1, x2, y2, w = 4, color }: SegProps) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: ((x1 + x2) / 2 - len / 2) * k,
        top: ((y1 + y2) / 2 - w / 2) * k,
        width: len * k,
        height: w * k,
        backgroundColor: color,
        transform: [{ rotate: `${ang}rad` }],
      }}
    />
  );
}

// The outline of a polygon.
export function Poly({
  k,
  pts,
  w = 4,
  color,
  closed = true,
}: {
  k: number;
  pts: [number, number][];
  w?: number;
  color: string;
  closed?: boolean;
}) {
  const n = closed ? pts.length : pts.length - 1;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        return <Seg key={i} k={k} x1={x1} y1={y1} x2={x2} y2={y2} w={w} color={color} />;
      })}
    </>
  );
}

// A rectangle, filled and/or outlined.
export function Box({
  k,
  x,
  y,
  w,
  h,
  fill,
  stroke,
  sw = 4,
}: {
  k: number;
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  sw?: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x * k,
        top: y * k,
        width: w * k,
        height: h * k,
        backgroundColor: fill,
        borderWidth: stroke ? sw * k : 0,
        borderColor: stroke,
      }}
    />
  );
}

// A filled triangle in a w × h box, pointing left, right, up or down.
export function FillTri({
  k,
  x,
  y,
  w,
  h,
  dir,
  color,
}: {
  k: number;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: "left" | "right" | "up" | "down";
  color: string;
}) {
  const t = "transparent";
  const s =
    dir === "left" || dir === "right"
      ? {
          borderTopWidth: (h / 2) * k,
          borderBottomWidth: (h / 2) * k,
          borderTopColor: t,
          borderBottomColor: t,
          ...(dir === "left"
            ? { borderRightWidth: w * k, borderRightColor: color }
            : { borderLeftWidth: w * k, borderLeftColor: color }),
        }
      : {
          borderLeftWidth: (w / 2) * k,
          borderRightWidth: (w / 2) * k,
          borderLeftColor: t,
          borderRightColor: t,
          ...(dir === "up"
            ? { borderBottomWidth: h * k, borderBottomColor: color }
            : { borderTopWidth: h * k, borderTopColor: color }),
        };
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", left: x * k, top: y * k, width: 0, height: 0, ...s }}
    />
  );
}

// Monospaced fonts give the decimal point a full character cell. Pull the
// characters on either side of each point closer, as on the real display.
// `marks` can add other narrow marks, such as the colon of a time.
export function tightenDots(text: string, letterSpacing: number, marks = "."): React.ReactNode {
  const next = (from: number) => {
    for (let j = from; j < text.length; j++) if (marks.includes(text[j])) return j;
    return -1;
  };
  if (next(0) < 0) return text;
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < text.length) {
    const j = next(i);
    if (j < 0) {
      out.push(text.slice(i));
      break;
    }
    if (j - 1 > i) out.push(text.slice(i, j - 1));
    out.push(
      <Text key={j} style={{ letterSpacing }}>
        {text.slice(Math.max(i, j - 1), j + 1)}
      </Text>
    );
    i = j + 1;
  }
  return out;
}

// One line of text in the cockpit font, vertically centred on y.
const HALO = "rgba(0, 0, 0, 0.85)";

export function Txt({
  k,
  x,
  y,
  size,
  color,
  align = "left",
  bold,
  halo,
  children,
}: {
  k: number;
  x: number;
  y: number;
  size: number;
  color: string;
  align?: "left" | "center" | "right";
  bold?: boolean;
  // A dark rim round the letters, for text drawn straight over the
  // attitude sphere's sky and ground.
  halo?: boolean;
  children: string;
}) {
  // Generous box: B612 Mono advances 0.635 em per character.
  const w = (children.length * 0.7 + 0.4) * size;
  const left = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  const lh = size * LINE_EM;
  return (
    <Text
      numberOfLines={1}
      allowFontScaling={false}
      style={{
        position: "absolute",
        left: left * k,
        top: (y - lh / 2) * k,
        width: w * k,
        height: lh * k,
        fontFamily: bold ? PFD_FONT_BOLD : PFD_FONT,
        fontSize: size * k,
        lineHeight: lh * k,
        color,
        textAlign: align,
        includeFontPadding: false,
        ...(halo && { textShadowColor: HALO, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: Math.max(1.5, 4 * k) }),
      }}
    >
      {tightenDots(children, -0.1 * size * k)}
    </Text>
  );
}
