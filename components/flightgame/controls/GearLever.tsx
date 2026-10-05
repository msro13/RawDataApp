// A320 landing gear lever and LDG GEAR indicator. The lever has a
// wheel-shaped knob, UP or DOWN, and a red arrow that lights with the
// L/G GEAR NOT DOWN warning. Each gear has a light: green ▼ down and
// locked, red UNLK in transit. Tap the lever to move it, or drag it.
import React, { useMemo, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { PEDESTAL } from "./pedestal";

type Props = {
  height: number;
  down: boolean; // lever position
  gearPos: number; // 0 up and locked … 1 down and locked
  warning: boolean; // L/G GEAR NOT DOWN
  onChange: (down: boolean) => void;
};

const DRAG_PX = 8;
const GREEN = "#3fe05c";
const RED_LIT = "#ff3b30";
const RED_OFF = "#4a1714";

export default function GearLever({ height, down, gearPos, warning, onChange }: Props) {
  const downRef = useRef(down);
  downRef.current = down;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .hitSlop(8)
        .onEnd((e) => {
          const next =
            e.translationY > DRAG_PX ? true : e.translationY < -DRAG_PX ? false : !downRef.current;
          if (next === downRef.current) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onChangeRef.current(next);
        }),
    []
  );

  const H = height;
  const lw = Math.round(H * 0.78);
  const slotX = lw * 0.34;
  const knob = lw * 0.5;
  const knobY = down ? H * 0.78 : H * 0.36;
  const font = Math.max(7, Math.min(10, H * 0.13));
  const unitW = Math.round(H * 0.34);
  const unitH = Math.round(H * 0.56);
  const locked = gearPos >= 1;
  const unlocked = gearPos > 0 && gearPos < 1;

  return (
    <View style={styles.row}>
      <GestureDetector gesture={pan}>
        <View style={[styles.plate, { width: lw, height: H }]}>
          {/* Red arrow: gear not down for landing. */}
          <View
            style={[
              styles.arrow,
              {
                left: slotX - H * 0.09,
                top: H * 0.04,
                borderLeftWidth: H * 0.09,
                borderRightWidth: H * 0.09,
                borderTopWidth: H * 0.11,
                borderTopColor: warning ? RED_LIT : RED_OFF,
              },
            ]}
          />
          <View
            style={[
              styles.slot,
              { left: slotX - 3, top: H * 0.3, height: H * 0.56 },
            ]}
          />
          <Text style={[styles.mark, { fontSize: font, top: H * 0.3, left: lw * 0.63 }]}>UP</Text>
          <Text style={[styles.mark, { fontSize: font, top: H * 0.72, left: lw * 0.63 }]}>DN</Text>
          {/* Wheel-shaped knob. */}
          <View
            style={[
              styles.knob,
              {
                left: slotX - knob / 2,
                top: knobY - knob / 2,
                width: knob,
                height: knob,
                borderRadius: knob / 2,
                borderWidth: knob * 0.16,
              },
            ]}
          >
            <View style={[styles.hub, { width: knob * 0.3, height: knob * 0.3, borderRadius: knob * 0.15 }]} />
          </View>
        </View>
      </GestureDetector>

      <View style={styles.indicator}>
        <Text style={[styles.caption, { fontSize: font }]}>LDG GEAR</Text>
        <View style={styles.units}>
          {["L", "N", "R"].map((g) => (
            <View key={g} style={[styles.unit, { width: unitW, height: unitH }]}>
              <Text
                style={[
                  styles.unlk,
                  { fontSize: font * 0.8, color: unlocked ? RED_LIT : "transparent" },
                ]}
              >
                UNLK
              </Text>
              <View
                style={[
                  styles.tri,
                  {
                    borderLeftWidth: unitW * 0.28,
                    borderRightWidth: unitW * 0.28,
                    borderTopWidth: unitH * 0.32,
                    borderTopColor: locked ? GREEN : "transparent",
                  },
                ]}
              />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  plate: {
    backgroundColor: PEDESTAL.plate,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: PEDESTAL.plateEdge,
    overflow: "hidden",
  },
  arrow: {
    position: "absolute",
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  slot: {
    position: "absolute",
    width: 6,
    backgroundColor: PEDESTAL.slot,
    borderRadius: 3,
  },
  mark: {
    position: "absolute",
    color: PEDESTAL.label,
    fontWeight: "800",
    includeFontPadding: false,
  },
  knob: {
    position: "absolute",
    backgroundColor: "#eef0f2",
    borderColor: "#9aa1a9",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
  },
  hub: {
    backgroundColor: "#5c636b",
  },
  indicator: {
    alignItems: "center",
  },
  caption: {
    color: "#ffffff",
    fontWeight: "700",
    marginBottom: 2,
  },
  units: {
    flexDirection: "row",
    gap: 3,
  },
  unit: {
    backgroundColor: "#0b0c0e",
    borderWidth: 1,
    borderColor: "#4a5058",
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  unlk: {
    fontWeight: "800",
    includeFontPadding: false,
  },
  tri: {
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});
