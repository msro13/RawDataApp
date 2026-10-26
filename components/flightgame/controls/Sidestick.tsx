import React, { useMemo, useRef, useState } from "react";
import { Image, Platform, StyleSheet, View, type ViewStyle } from "react-native";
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
  knobMax?: number; // largest knob, px (larger on the iPad)
  // A recessed panel filling the touch area instead of the round well, so
  // the whole area reads as the stick's.
  panel?: boolean;
};

const CENTERING_RETURN = true;
// Thumb travel (dp) for full deflection on each axis: from the middle of the
// touch area to just inside its edge, so a thumb that starts in the middle
// reaches the stop before it runs off the panel. Fine control near neutral
// comes from the flight model's stick shaping (stickExpo). A tiny area keeps
// some travel, so the stick is not twitchy.
const REACH = 0.85;
const MIN_TRAVEL = 40;

function Sidestick({ size, zoneWidth, zoneHeight, onChange, knobMax = 88, panel = false }: Props) {
  const [value, setValue] = useState<SidestickValue>({ x: 0, y: 0 });

  const travel = (zone: number | undefined) => Math.max(((zone ?? size) / 2) * REACH, MIN_TRAVEL);
  const travelRef = useRef({ x: travel(zoneWidth), y: travel(zoneHeight) });
  travelRef.current = { x: travel(zoneWidth), y: travel(zoneHeight) };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const update = (dx: number, dy: number, released: boolean) => {
    if (released && CENTERING_RETURN) {
      const next = { x: 0, y: 0 };
      setValue(next);
      onChangeRef.current(next);
      return;
    }
    const x = Math.max(-1, Math.min(1, dx / travelRef.current.x));
    const y = Math.max(-1, Math.min(1, dy / travelRef.current.y));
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
  const knobSize = Math.max(56, Math.min(knobMax, size * 0.46));
  const knobX = value.x * knobOffset;
  const knobY = value.y * knobOffset;

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.zone, { width: zoneWidth ?? size, height: zoneHeight ?? size }]}>
        {panel ? (
          <View style={styles.panel} />
        ) : (
          <View style={[styles.well, WELL, { width: size * 0.84, height: size * 0.84 }]} />
        )}
        <View
          style={[
            styles.knob,
            { width: knobSize, height: knobSize, transform: [{ translateX: knobX }, { translateY: knobY }] },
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

// The stick's well in the side console: a recessed disc, lit from above.
const WELL = {
  backgroundColor: "#3a4552",
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "radial-gradient(circle at 50% 42%, #29313b 0%, #333c47 48%, #45515f 78%, #56636f 100%)",
  boxShadow: "inset 0px 3px 7px rgba(0, 0, 0, 0.55), 0px 1px 0px rgba(255, 255, 255, 0.16)",
} as ViewStyle;

const styles = StyleSheet.create({
  zone: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  well: {
    position: "absolute",
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.35)",
  },
  panel: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 6,
    backgroundColor: "#4c5964",
  },
  knob: {
    alignItems: "center",
    justifyContent: "center",
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(Sidestick);
