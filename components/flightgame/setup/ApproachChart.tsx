// The setup screen's reference map: a plan view of the final approach,
// course up (runway at the top, approach from below), zoomed to fit the
// chosen start. Distances are NM along the final approach course from the
// threshold (u) and across it, positive to the right seen inbound (v).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Seg } from "@/components/flightgame/pfd/prims";
import { INTERCEPT_LEAD_NM, type GameStart } from "@/sim/headless/scenarios";

type Props = {
  width: number;
  height: number;
  start: GameStart;
  headingDeg: number;
  runwayId: string; // e.g. "09"
  gsInterceptNm: number; // where the glideslope meets 3,000 ft
};

const C = {
  bg: "#0a1019",
  grid: "rgba(150, 175, 200, 0.07)",
  course: "#e05cff",
  feather: "rgba(64, 196, 255, 0.10)",
  tick: "rgba(255, 255, 255, 0.55)",
  label: "#8b98a8",
  runway: "#e8edf2",
  path: "#3fe05c",
  aircraft: "#ffd23f",
  ring: "#ffffff",
  gs: "#45d3f7",
};
const RUNWAY_NM = 1.6; // about 3 km
const LOC_HALF_ANGLE = 2.5; // degrees: the localizer's full-scale width

function Dashed({ x1, y1, x2, y2, color, w = 2 }: { x1: number; y1: number; x2: number; y2: number; color: string; w?: number }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.max(1, Math.floor(len / 10));
  const parts: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = Math.min(1, a + 0.6 / n);
    parts.push(
      <Seg key={i} k={1} x1={x1 + (x2 - x1) * a} y1={y1 + (y2 - y1) * a} x2={x1 + (x2 - x1) * b} y2={y1 + (y2 - y1) * b} w={w} color={color} />
    );
  }
  return <>{parts}</>;
}

// Own-aircraft symbol, ND style, pointing up before rotation.
function Aircraft({ x, y, rotate, size }: { x: number; y: number; rotate: number; size: number }) {
  const bar = Math.max(2.5, size * 0.11);
  return (
    <View
      pointerEvents="none"
      style={[styles.aircraft, { left: x - size / 2, top: y - size / 2, width: size, height: size, transform: [{ rotate: `${rotate}deg` }] }]}
    >
      <View style={[styles.part, { left: size / 2 - bar / 2, top: 0, width: bar, height: size, borderRadius: bar / 2 }]} />
      <View style={[styles.part, { left: size * 0.12, top: size * 0.3, width: size * 0.76, height: bar * 1.1 }]} />
      <View style={[styles.part, { left: size * 0.33, top: size * 0.84, width: size * 0.34, height: bar }]} />
    </View>
  );
}

export default function ApproachChart({ width: W, height: H, start, headingDeg, runwayId, gsInterceptNm }: Props) {
  const theta = (start.angleDeg * Math.PI) / 180;
  const lead = start.angleDeg > 0 ? INTERCEPT_LEAD_NM : 0;
  const sideSign = start.side === "R" ? 1 : -1;
  const startU = start.distNm + lead * Math.cos(theta);
  const startV = sideSign * lead * Math.sin(theta);

  // Fit: runway to just past the start, across enough for the intercept.
  const uMin = -RUNWAY_NM - 0.6;
  const uMax = Math.max(startU + 1.6, 6);
  const vMax = Math.max(Math.abs(startV) + 1.2, 2.2);
  const padTop = 18;
  const padBottom = 30;
  const k = Math.min((H - padTop - padBottom) / (uMax - uMin), (W / 2 - 16) / vMax);
  const cx = W / 2;
  const yThr = padTop + -uMin * k;
  const X = (v: number) => cx + v * k;
  const Y = (u: number) => yThr + u * k;

  const grid: React.ReactNode[] = [];
  for (let u = Math.ceil(uMin); u <= uMax; u++) {
    grid.push(<View key={`h${u}`} style={[styles.gridH, { top: Y(u), width: W }]} />);
  }
  for (let v = -Math.floor(W / 2 / k); v <= W / 2 / k; v++) {
    grid.push(<View key={`v${v}`} style={[styles.gridV, { left: X(v), height: H }]} />);
  }

  const labelEvery = k > 22 ? 1 : k > 11 ? 2 : 5;
  const ticks: React.ReactNode[] = [];
  // The aircraft covers the label at its own distance when on the course.
  const underAircraft = (u: number) => Math.abs(u - startU) < 0.8 && Math.abs(startV) < 0.6;
  for (let u = 1; u <= uMax; u++) {
    const major = u % labelEvery === 0 && !underAircraft(u);
    const long = u % labelEvery === 0;
    ticks.push(<Seg key={`t${u}`} k={1} x1={X(0) - (long ? 6 : 4)} y1={Y(u)} x2={X(0) + (long ? 6 : 4)} y2={Y(u)} w={1.4} color={C.tick} />);
    if (major) {
      ticks.push(
        <Text key={`l${u}`} style={[styles.label, { left: X(0) - 46, top: Y(u) - 7, width: 34, textAlign: "right" }]}>
          {u}
        </Text>
      );
    }
  }

  const featherEnd = uMax;
  const featherHalf = featherEnd * Math.tan((LOC_HALF_ANGLE * Math.PI) / 180) * k;
  const runwayW = Math.max(7, 0.03 * k);
  const ix = X(0);
  const iy = Y(start.distNm);
  const sx = X(startV);
  const sy = Y(startU);
  const acSize = Math.max(22, Math.min(30, k * 0.9));

  return (
    <View style={[styles.chart, { width: W, height: H }]}>
      {grid}
      {/* Localizer coverage and the final approach course. */}
      <View
        style={[
          styles.feather,
          {
            left: ix - featherHalf,
            top: yThr,
            borderLeftWidth: featherHalf,
            borderRightWidth: featherHalf,
            borderBottomWidth: featherEnd * k,
          },
        ]}
      />
      <Seg k={1} x1={ix} y1={yThr} x2={ix} y2={Y(featherEnd)} w={2} color={C.course} />
      {ticks}

      {/* Runway. */}
      <View style={[styles.runway, { left: ix - runwayW / 2, top: Y(-RUNWAY_NM), width: runwayW, height: RUNWAY_NM * k }]} />
      <Text style={[styles.runwayId, { left: ix + runwayW / 2 + 6, top: Y(-RUNWAY_NM / 2) - 8 }]}>RWY {runwayId}</Text>

      {/* Glideslope intercept at 3,000 ft. */}
      {gsInterceptNm < uMax && (
        <>
          <View style={[styles.gsMark, { left: ix - 5, top: Y(gsInterceptNm) - 5 }]} />
          <Text style={[styles.gsLabel, { left: ix + 10, top: Y(gsInterceptNm) - 7 }]}>G/S 3,000 ft</Text>
        </>
      )}

      {/* The start: intercept path, joining point, aircraft. */}
      {lead > 0 && <Dashed x1={sx} y1={sy} x2={ix} y2={iy} color={C.path} />}
      {lead > 0 && <View style={[styles.ring, { left: ix - 7, top: iy - 7 }]} />}
      <Aircraft x={sx} y={sy} rotate={-sideSign * start.angleDeg} size={acSize} />
      <Text
        style={[
          styles.hdg,
          { top: sy - 8 },
          startV >= 0 ? { left: sx + acSize * 0.6 } : { left: sx - acSize * 0.6 - 90, width: 90, textAlign: "right" },
        ]}
      >
        HDG {String(headingDeg).padStart(3, "0")}°
      </Text>

      {/* North (the chart is course up) and a scale. */}
      <View style={styles.north}>
        <Text style={styles.northText}>N</Text>
        <View style={[styles.northArrow, { transform: [{ rotate: "-90deg" }] }]} />
      </View>
      <View style={[styles.scale, { width: k }]} />
      <Text style={[styles.label, { left: 12 + k + 6, bottom: 9 }]}>1 NM</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    backgroundColor: C.bg,
    overflow: "hidden",
  },
  gridH: {
    position: "absolute",
    left: 0,
    height: 1,
    backgroundColor: C.grid,
  },
  gridV: {
    position: "absolute",
    top: 0,
    width: 1,
    backgroundColor: C.grid,
  },
  feather: {
    position: "absolute",
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: C.feather,
  },
  label: {
    position: "absolute",
    color: C.label,
    fontSize: 11,
    fontWeight: "600",
  },
  runway: {
    position: "absolute",
    backgroundColor: "#2a313a",
    borderWidth: 1.5,
    borderColor: C.runway,
    borderRadius: 1,
  },
  runwayId: {
    position: "absolute",
    color: C.runway,
    fontSize: 12,
    fontWeight: "700",
  },
  gsMark: {
    position: "absolute",
    width: 10,
    height: 10,
    borderWidth: 2,
    borderColor: C.gs,
    transform: [{ rotate: "45deg" }],
  },
  gsLabel: {
    position: "absolute",
    color: C.gs,
    fontSize: 11,
    fontWeight: "600",
  },
  ring: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: C.ring,
  },
  aircraft: {
    position: "absolute",
  },
  part: {
    position: "absolute",
    backgroundColor: C.aircraft,
    borderRadius: 1,
  },
  hdg: {
    position: "absolute",
    color: C.aircraft,
    fontSize: 12,
    fontWeight: "700",
  },
  north: {
    position: "absolute",
    left: 12,
    top: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  northText: {
    color: C.label,
    fontSize: 11,
    fontWeight: "700",
    marginRight: 4,
  },
  northArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 9,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: C.label,
  },
  scale: {
    position: "absolute",
    left: 12,
    bottom: 14,
    height: 2,
    backgroundColor: C.label,
  },
});
