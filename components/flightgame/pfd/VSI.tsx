import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  vsFpm: number;
  altFt: number; // height above the runway, for the amber thresholds
  width: number;
  height: number;
};

// Airbus vertical speed scale: ±6,000 fpm, non-linear so the needle is
// precise near zero. Position as a fraction of the half-height:
// 1,000 fpm → 0.55, 2,000 → 0.77, 6,000 → 1.0 (measured from the A320/A350
// PFD layout).
const MAX_FPM = 6000;
const MARGIN = 10;
const SCALE: [number, number][] = [
  [0, 0],
  [1000, 0.55],
  [2000, 0.77],
  [MAX_FPM, 1],
];

export function fpmToUnit(fpm: number): number {
  const a = Math.min(Math.abs(fpm), MAX_FPM);
  for (let k = 1; k < SCALE.length; k++) {
    const [v1, u1] = SCALE[k];
    if (a <= v1) {
      const [v0, u0] = SCALE[k - 1];
      return Math.sign(fpm) * (u0 + ((a - v0) / (v1 - v0)) * (u1 - u0));
    }
  }
  return Math.sign(fpm);
}

// Green normally; amber beyond the scale or when sinking fast close to the
// ground (Airbus thresholds).
function isAmber(fpm: number, altFt: number): boolean {
  return (
    Math.abs(fpm) > MAX_FPM ||
    (fpm < -2000 && altFt < 2500) ||
    (fpm < -1200 && altFt < 1000)
  );
}

const LABELLED = [1, 2, 6]; // thousands of fpm
const SMALL = [0.5, 1.5];
const TICK_X = 11;
const TIP_X = 18; // needle tip, just right of the ticks
const PIVOT_OUTSIDE = 34; // needle pivot, this far right of the scale

export default function VSI({ vsFpm, altFt, width, height }: Props) {
  const half = height / 2 - MARGIN;
  const cy = height / 2;
  const yOf = (fpm: number) => cy - fpmToUnit(fpm) * half;

  // The needle points from a pivot off the right of the scale to the
  // speed on the scale; only the part over the scale is visible.
  const tipY = yOf(vsFpm);
  const pivotX = width + PIVOT_OUTSIDE;
  const dx = pivotX - TIP_X;
  const dy = cy - tipY;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const color = isAmber(vsFpm, altFt) ? "#ffb300" : "#00ff00";
  const showReadout = Math.abs(vsFpm) >= 200;

  // Narrower above ±1,500 fpm, as on the real scale.
  const taperH = (1 - fpmToUnit(1500)) * half + MARGIN;
  const taperW = width * 0.35;

  return (
    <View style={[styles.wrap, { width, height }]}>
      <View style={styles.body} />
      <View
        style={[
          styles.cut,
          {
            top: 0,
            borderTopWidth: taperH,
            borderLeftWidth: taperW,
            borderTopColor: "#000",
          },
        ]}
      />
      <View
        style={[
          styles.cut,
          {
            bottom: 0,
            borderBottomWidth: taperH,
            borderLeftWidth: taperW,
            borderBottomColor: "#000",
          },
        ]}
      />

      {LABELLED.flatMap((k) => [k, -k]).map((k) => {
        const y = yOf(k * 1000);
        return (
          <React.Fragment key={k}>
            <Text style={[styles.label, { top: y - 7 }]}>{Math.abs(k)}</Text>
            <View style={[styles.tick, { top: y - 1, width: 5 }]} />
          </React.Fragment>
        );
      })}
      {SMALL.flatMap((k) => [k, -k]).map((k) => (
        <View
          key={k}
          style={[styles.tick, { top: yOf(k * 1000) - 1, width: 3 }]}
        />
      ))}

      <View
        style={[
          styles.needle,
          {
            left: TIP_X,
            top: tipY - 1.5,
            width: len,
            backgroundColor: color,
            transform: [
              { translateX: -len / 2 },
              { rotate: `${angle}rad` },
              { translateX: len / 2 },
            ],
          },
        ]}
      />

      {showReadout && (
        <View
          style={[
            styles.readoutBox,
            vsFpm > 0 ? { top: tipY - 17 } : { top: tipY + 3 },
          ]}
        >
          <Text style={[styles.readout, { color }]}>
            {String(Math.min(99, Math.round(Math.abs(vsFpm) / 100))).padStart(2, "0")}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    backgroundColor: "#000",
  },
  body: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#5c5f63",
  },
  cut: {
    position: "absolute",
    right: 0,
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
  },
  label: {
    position: "absolute",
    left: 2,
    width: 8,
    color: "#ffffff",
    fontSize: 11,
    lineHeight: 14,
    fontFamily: "Courier",
    fontWeight: "700",
  },
  tick: {
    position: "absolute",
    left: TICK_X,
    height: 2,
    backgroundColor: "#ffffff",
  },
  needle: {
    position: "absolute",
    height: 3,
  },
  readoutBox: {
    position: "absolute",
    left: TIP_X - 2,
    paddingHorizontal: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
  },
  readout: {
    fontSize: 12,
    lineHeight: 14,
    fontFamily: "Courier",
    fontWeight: "700",
  },
});
