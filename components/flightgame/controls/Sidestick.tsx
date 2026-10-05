import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, View, Image } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

export type SidestickValue = {
  x: number;
  y: number;
};

type Props = {
  size: number; // the drawn stick
  // Touch area, centred on the stick; defaults to the stick's size. A
  // larger area makes the stick easy to grab on small screens.
  zoneWidth?: number;
  zoneHeight?: number;
  onChange: (v: SidestickValue) => void;
};

const CENTERING_RETURN = true;
// Thumb travel (dp) for full deflection: twice the stick's radius, so small
// thumb movements give small commands. A small stick (narrow phones) keeps
// the travel of a 170 dp one, so it is no more sensitive.
const TRAVEL_PER_SIZE = 1.0;
const MIN_TRAVEL = 170;

function Sidestick({ size, zoneWidth, zoneHeight, onChange }: Props) {
  const [value, setValue] = useState<SidestickValue>({ x: 0, y: 0 });

  const travelRef = useRef(Math.max(size * TRAVEL_PER_SIZE, MIN_TRAVEL));
  travelRef.current = Math.max(size * TRAVEL_PER_SIZE, MIN_TRAVEL);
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
      <View style={[styles.zone, { width: zoneWidth ?? size, height: zoneHeight ?? size }]}>
        <View style={[styles.ring, { width: size * 0.8, height: size * 0.8 }]} />
        <View style={[styles.crossH, { width: size * 0.8 }]} />
        <View style={[styles.crossV, { height: size * 0.8 }]} />
        <View
          style={[
            styles.knob,
            { transform: [{ translateX: knobX }, { translateY: knobY }] },
          ]}
        >
          <Image
            source={require("@/components/flightgame/controls/sidestick.png")}
            style={{ width: "100%", height: "100%", resizeMode: "contain" }}
          />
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
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  crossH: {
    position: "absolute",
    height: 1,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  crossV: {
    position: "absolute",
    width: 1,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  knob: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(Sidestick);
