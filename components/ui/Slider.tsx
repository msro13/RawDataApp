// A slider on the app's dark cards, its filled part the app's sky blue, for the web and Android (iOS has SwiftUI's,
// Slider.ios.tsx): a track, its filled part and a round thumb; a touch
// anywhere on it moves the thumb there, and dragging follows the finger
// (React Native's touch responder; the track and thumb take no touches, so
// the positions are the slider's own). It stops on its steps and calls
// onChange only when the stepped value changes. VoiceOver and TalkBack
// adjust it a step at a time.
import React, { useState } from "react";
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";

import { lookStyles } from "@/components/ui/scheme";

import { valueAt, type SliderProps } from "./Slider.types";

const THUMB = 28;
const TRACK = 6;
const HEIGHT = 44;

export default function Slider({ value, min, max, step, onChange, label, valueText }: SliderProps) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const span = Math.max(1, width - THUMB);
  const fraction = max > min ? (value - min) / (max - min) : 0;

  const to = (e: GestureResponderEvent) => {
    const v = valueAt((e.nativeEvent.locationX - THUMB / 2) / span, min, max, step);
    if (v !== value) onChange(v);
  };
  const nudge = (dir: 1 | -1) => {
    const v = Math.min(max, Math.max(min, value + dir * step));
    if (v !== value) onChange(v);
  };

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={styles.hit}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={to}
      onResponderMove={to}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: valueText }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === "increment" ? 1 : -1)}
    >
      <View pointerEvents="none" style={styles.track}>
        <View style={[styles.fill, { width: THUMB / 2 + fraction * span }]} />
      </View>
      {width > 0 && <View pointerEvents="none" style={[styles.thumb, { left: fraction * span }]} />}
    </View>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  hit: {
    height: HEIGHT,
    justifyContent: "center",
    cursor: "pointer",
    userSelect: "none",
  },
  track: {
    height: TRACK,
    borderRadius: TRACK / 2,
    backgroundColor: HOME.fieldEdge,
    overflow: "hidden",
  },
  fill: {
    height: TRACK,
    backgroundColor: HOME.sky,
  },
  thumb: {
    position: "absolute",
    top: (HEIGHT - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: "#FFFFFF",
    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.35)",
  },
}));
