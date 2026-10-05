// A320 flaps lever, right of the thrust levers on the pedestal: 0 forward
// (top) to FULL aft, one gate per position. Drag the handle, or tap above or
// below it to move one position.
import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { PEDESTAL, markingFont } from "./pedestal";

type Props = {
  width: number;
  height: number;
  onChange: (position: number) => void; // 0, 1, 2, 3, 4 = FULL
  initial?: number;
};

const POSITIONS = ["0", "1", "2", "3", "FULL"];
const LAST = POSITIONS.length - 1;
// Travel and slot as fractions of the plate; the gates are marked on the
// outer (right) side.
const TOP = 0.1;
const BOTTOM = 0.72;
const SLOT_X = 0.27;
const TAP_PX = 6; // a touch that moves less than this is a tap

function FlapsLever({ width, height, onChange, initial = 0 }: Props) {
  const [position, setPosition] = useState(initial);
  const positionRef = useRef(initial);
  const startRef = useRef(initial);
  const heightRef = useRef(height);
  heightRef.current = height;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(() => {
    const step = () => ((BOTTOM - TOP) * Math.max(heightRef.current, 1)) / LAST;
    const set = (next: number) => {
      if (next === positionRef.current) return;
      Haptics.selectionAsync().catch(() => {});
      positionRef.current = next;
      setPosition(next);
      onChangeRef.current(next);
    };
    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .onBegin(() => {
        startRef.current = positionRef.current;
      })
      .onUpdate((e) => {
        if (Math.abs(e.translationY) < TAP_PX) return;
        const raw = startRef.current + e.translationY / step();
        set(Math.max(0, Math.min(LAST, Math.round(raw))));
      })
      .onEnd((e) => {
        if (Math.abs(e.translationY) >= TAP_PX) return;
        const handleY = (TOP + (positionRef.current / LAST) * (BOTTOM - TOP)) * heightRef.current;
        const dir = e.y < handleY - step() / 3 ? -1 : e.y > handleY + step() / 3 ? 1 : 0;
        set(Math.max(0, Math.min(LAST, positionRef.current + dir)));
      });
  }, []);

  const W = width;
  const H = height;
  const font = markingFont(W * 2.2);
  const yOf = (n: number) => (TOP + (n / LAST) * (BOTTOM - TOP)) * H;
  const slotW = Math.max(6, W * 0.14);
  const slotX = SLOT_X * W;
  const handleW = W * 0.42;
  const handleH = Math.max(13, H * 0.07);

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
        {POSITIONS.map((label, n) => (
          <React.Fragment key={label}>
            <View style={[styles.gate, { left: slotX + slotW / 2, top: yOf(n) - 1.5 }]} />
            <Text
              style={[
                styles.label,
                {
                  fontSize: font,
                  lineHeight: font * 1.1,
                  top: yOf(n) - font * 0.55,
                  left: slotX + handleW / 2 + 3,
                },
              ]}
            >
              {label}
            </Text>
          </React.Fragment>
        ))}
        {/* The handle: a light-grey flap section with a darker trailing edge. */}
        <View
          style={[
            styles.handle,
            {
              left: slotX - handleW / 2,
              width: handleW,
              top: yOf(position) - handleH / 2,
              height: handleH,
              borderTopLeftRadius: handleH * 0.5,
              borderTopRightRadius: handleH * 0.5,
              borderBottomLeftRadius: handleH * 0.2,
              borderBottomRightRadius: handleH * 0.2,
            },
          ]}
        >
          <View style={[styles.trailingEdge, { height: handleH * 0.32 }]} />
        </View>
        <View style={[styles.title, { top: (BOTTOM + 0.09) * H }]}>
          <Text style={[styles.titleText, { fontSize: font * 0.9, lineHeight: font }]}>FLAPS</Text>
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
  gate: {
    position: "absolute",
    width: 6,
    height: 3,
    backgroundColor: PEDESTAL.notch,
  },
  label: {
    position: "absolute",
    color: PEDESTAL.label,
    fontWeight: "800",
    includeFontPadding: false,
  },
  handle: {
    position: "absolute",
    backgroundColor: "#d3d8de",
    borderWidth: 1,
    borderColor: "#5b6168",
    overflow: "hidden",
    elevation: 4,
  },
  trailingEdge: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#8d949c",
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
export default React.memo(FlapsLever);
