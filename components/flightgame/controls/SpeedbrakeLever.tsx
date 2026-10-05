// A320 speedbrake lever, left of the thrust levers on the pedestal: forward
// (top) is RET, aft is FULL. It moves continuously with clicks at RET, 1/2
// and FULL.
import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { PEDESTAL, markingFont } from "./pedestal";

type Props = {
  width: number;
  height: number;
  onChange: (v: number) => void; // 0 RET … 1 FULL
  initial?: number;
};

// Travel and slot as fractions of the plate; the markings are on the outer
// (left) side.
const TOP = 0.1;
const BOTTOM = 0.72;
const SLOT_X = 0.72;
const DETENTS = [
  { v: 0, label: "RET" },
  { v: 0.5, label: "1/2" },
  { v: 1, label: "FULL" },
];
const CAPTURE = 0.06;

function SpeedbrakeLever({ width, height, onChange, initial = 0 }: Props) {
  const [value, setValue] = useState(initial);
  const valueRef = useRef(initial);
  const startRef = useRef(initial);
  const heightRef = useRef(height);
  heightRef.current = height;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => {
          startRef.current = valueRef.current;
        })
        .onUpdate((e) => {
          const travel = (BOTTOM - TOP) * Math.max(heightRef.current, 1);
          const raw = Math.max(0, Math.min(1, startRef.current + e.translationY / travel));
          const detent = DETENTS.find((d) => Math.abs(raw - d.v) < CAPTURE);
          const next = detent ? detent.v : raw;
          if (detent && next !== valueRef.current) Haptics.selectionAsync().catch(() => {});
          valueRef.current = next;
          setValue(next);
          onChangeRef.current(next);
        }),
    []
  );

  const W = width;
  const H = height;
  const font = markingFont(W * 2.4);
  const yOf = (v: number) => (TOP + v * (BOTTOM - TOP)) * H;
  const slotW = Math.max(6, W * 0.16);
  const slotX = SLOT_X * W;
  const headW = W * 0.46;
  const headH = Math.max(12, H * 0.065);

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.plate, { width: W, height: H }]}>
        <View
          style={[
            styles.slot,
            {
              left: slotX - slotW / 2,
              width: slotW,
              top: (TOP - 0.04) * H,
              height: (BOTTOM - TOP + 0.08) * H,
            },
          ]}
        />
        {DETENTS.map((d) => (
          <React.Fragment key={d.label}>
            <View style={[styles.notch, { left: slotX - slotW / 2 - 5, top: yOf(d.v) - 1.5 }]} />
            <Text
              style={[
                styles.label,
                {
                  fontSize: font,
                  lineHeight: font * 1.1,
                  top: yOf(d.v) - font * 0.55,
                  right: W - (slotX - slotW / 2 - 5),
                },
              ]}
            >
              {d.label}
            </Text>
          </React.Fragment>
        ))}
        <View
          style={[
            styles.head,
            {
              left: slotX - headW / 2,
              width: headW,
              top: yOf(value) - headH / 2,
              height: headH,
              borderRadius: headH * 0.3,
            },
          ]}
        >
          <View style={[styles.shine, { height: headH * 0.35 }]} />
        </View>
        <View style={[styles.title, { top: (BOTTOM + 0.08) * H }]}>
          {["SPEED", "BRAKE"].map((l) => (
            <Text key={l} style={[styles.titleText, { fontSize: font * 0.85, lineHeight: font }]}>
              {l}
            </Text>
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  plate: {
    backgroundColor: PEDESTAL.plate,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: PEDESTAL.plateEdge,
    overflow: "hidden",
  },
  slot: {
    position: "absolute",
    backgroundColor: PEDESTAL.slot,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: PEDESTAL.slotFrame,
  },
  notch: {
    position: "absolute",
    width: 5,
    height: 3,
    backgroundColor: PEDESTAL.notch,
  },
  label: {
    position: "absolute",
    color: PEDESTAL.label,
    fontWeight: "800",
    includeFontPadding: false,
  },
  head: {
    position: "absolute",
    backgroundColor: PEDESTAL.lever,
    borderWidth: 1,
    borderColor: PEDESTAL.leverEdge,
    overflow: "hidden",
    elevation: 4,
  },
  shine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  title: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  titleText: {
    color: PEDESTAL.label,
    fontWeight: "800",
    includeFontPadding: false,
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(SpeedbrakeLever);
