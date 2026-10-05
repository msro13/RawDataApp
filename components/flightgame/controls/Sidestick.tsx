import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

export type SidestickValue = {
  x: number;
  y: number;
};

type Props = {
  size: number;
  onChange: (v: SidestickValue) => void;
};

const CENTERING_RETURN = true;
// Thumb travel (dp) for full deflection: twice the stick's radius, so small
// thumb movements give small commands.
const TRAVEL_PER_SIZE = 1.0;

export default function Sidestick({ size, onChange }: Props) {
  const [value, setValue] = useState<SidestickValue>({ x: 0, y: 0 });

  const travelRef = useRef(size * TRAVEL_PER_SIZE);
  travelRef.current = size * TRAVEL_PER_SIZE;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const update = (dx: number, dy: number, released: boolean) => {
    if (released && CENTERING_RETURN) {
      const next = { x: 0, y: 0 };
      setValue(next);
      onChangeRef.current(next);
      return;
    }
    const travel = Math.max(travelRef.current, 1);
    const x = Math.max(-1, Math.min(1, dx / travel));
    const y = Math.max(-1, Math.min(1, dy / travel));
    const next = { x, y };
    setValue(next);
    onChangeRef.current(next);
  };

  // Gesture handler (not PanResponder) so the stick and thrust lever can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => update(0, 0, false))
        .onUpdate((e) => update(e.translationX, e.translationY, false))
        .onFinalize(() => update(0, 0, true)),
    []
  );

  const knobOffset = size * 0.4;
  const knobX = value.x * knobOffset;
  const knobY = value.y * knobOffset;

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.zone, { width: size, height: size }]}>
        <View style={styles.ring} />
        <View style={styles.ringInner} />
        <View style={styles.crossH} />
        <View style={styles.crossV} />
        <View
          style={[
            styles.knob,
            { transform: [{ translateX: knobX }, { translateY: knobY }] },
          ]}
        >
          <View style={styles.knobCap}>
            <View style={styles.knobGrip} />
            <View style={styles.knobGrip} />
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  zone: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  ring: {
    position: "absolute",
    width: "84%",
    height: "84%",
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: "rgba(120,200,255,0.35)",
    backgroundColor: "rgba(14,18,25,0.7)",
  },
  ringInner: {
    position: "absolute",
    width: "42%",
    height: "42%",
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(120,200,255,0.18)",
  },
  crossH: {
    position: "absolute",
    width: "84%",
    height: 1,
    backgroundColor: "rgba(120,200,255,0.18)",
  },
  crossV: {
    position: "absolute",
    height: "84%",
    width: 1,
    backgroundColor: "rgba(120,200,255,0.18)",
  },
  knob: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2A313C",
    borderWidth: 2,
    borderColor: "#4A5565",
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  knobCap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#171C24",
    borderWidth: 1,
    borderColor: "#00E0A0",
  },
  knobGrip: {
    width: 20,
    height: 2,
    borderRadius: 1,
    backgroundColor: "rgba(0,224,160,0.7)",
  },
});
