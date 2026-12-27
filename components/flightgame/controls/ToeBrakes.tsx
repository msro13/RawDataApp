// The toe brakes as a pad beside the rudder slider (decided 8 Dec 2026, the
// user, for LOSS OF BRAKING: "a BRAKES pad near the rudder slider, press
// harder for more pressure"). A phone cannot feel how hard a finger
// presses, so the pad reads how far along it the thumb is: at the left
// edge nothing, at the right edge both pedals fully down; let go, the
// pedals come up. The model gets each new travel, 0..1 (GameControls.brakes:
// the pressure goes with its square in alternate braking, 1,000 PSI at 58 %,
// sim/failures/brakes.ts). The fill moves on the UI thread (a worklet); the
// value goes to the game through scheduleOnRN. No mark for 1,000 PSI: as
// in the aircraft, the BRAKES PRESS indicator tells (BrakePanel.tsx).
import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { MOVING } from "@/components/flightgame/pfd/live";
import { COLORS, PFD_FONT, UI } from "@/components/flightgame/theme";

type Props = {
  width: number;
  height: number; // the caption and the pad; in a low strip the caption on the pad
  onChange: (v: number) => void;
};

const PAD_H = 18;
const RELEASE_MS = 100;

// The travel for the thumb at `x` along a pad `w` wide, 0..1.
function travel(x: number, w: number): number {
  "worklet";
  return Math.max(0, Math.min(1, x / Math.max(1, w)));
}

export default function ToeBrakes({ width, height, onChange }: Props) {
  const v = useSharedValue(0);
  const emit = useCallback((d: number) => onChange(d), [onChange]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((e) => {
          "worklet";
          const d = travel(e.x, width);
          v.set(d);
          scheduleOnRN(emit, d);
        })
        .onUpdate((e) => {
          "worklet";
          const d = travel(e.x, width);
          if (d === v.get()) return;
          v.set(d);
          scheduleOnRN(emit, d);
        })
        .onFinalize(() => {
          "worklet";
          v.set(withTiming(0, { duration: RELEASE_MS }));
          scheduleOnRN(emit, 0);
        }),
    [width, emit, v]
  );

  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, v.get()) }] }));
  const captionH = Math.max(0, height - PAD_H - 6);
  const low = captionH < 10;
  const padH = low ? height - 4 : PAD_H;

  return (
    <View style={{ width, height }} accessible accessibilityLabel="Toe brakes: slide right to press harder, let go to release">
      {!low && (
        <Text style={[styles.caption, { height: captionH, fontSize: Math.min(13, captionH - 1) }]}>BRAKES</Text>
      )}
      <GestureDetector gesture={pan}>
        <View style={[styles.touch, { width }, low && { height, marginTop: 0 }]}>
          <View style={[styles.pad, { width, height: padH }]}>
            <Animated.View style={[MOVING, styles.fill, { width }, fill]} />
            {low && <Text style={[styles.caption, { fontSize: 12, lineHeight: padH - 2 }]}>BRAKES</Text>}
          </View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: {
    color: UI.text,
    fontFamily: PFD_FONT,
    textAlign: "center",
    letterSpacing: 1,
  },
  touch: {
    height: PAD_H + 12,
    justifyContent: "center",
    marginTop: -6,
  },
  pad: {
    borderRadius: 4,
    backgroundColor: UI.barGlass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.glassEdge,
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: COLORS.green,
    opacity: 0.75,
    transformOrigin: "left",
  },
});
