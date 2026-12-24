// The rudder pedals as a slider (decided 7 Dec 2026, the user, from a
// sketch on a screenshot: "RUDDER", L and R either side of a track, to
// decrab in a crosswind's flare). The knob goes where the thumb is along
// the track, left for the left pedal; let go, it springs back to the
// middle, as pedals centre. The model gets each new deflection, −1..1,
// right + (Inputs.rudder): in the air it yaws the nose, on the runway it
// steers as the stick's left and right do (sim/aircraft/profile.ts,
// RudderSpec).
//
// The knob moves on the UI thread (a worklet), so it follows the thumb
// while the JS thread runs the simulation; the value goes to the game
// through scheduleOnRN.
import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { detent, knobTick } from "../haptics";
import { stickLandmark } from "./a320ControlFeel";
import { MOVING } from "@/components/flightgame/pfd/live";
import { COCKPIT, PFD_FONT, PFD_FONT_BOLD, UI } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";

type Props = {
  tactile?: boolean;
  width: number;
  height: number; // the caption and the track
  onChange: (v: number) => void;
  joystick?: SharedValue<number>; // a computer's joystick: the knob follows it, let go
};

// The knob: wide and tall enough to grab at a glance (21 Dec 2026, the
// user: "make the knob bigger"), its height what the row leaves under the
// caption, between KNOB_H's bounds; narrower on a short track (the A320's
// half-width rudder on a phone in landscape), so it keeps its travel.
const KNOB_W = { min: 18, max: 44 };
const KNOB_SHARE = 0.3; // of the track, at most
const KNOB_H = { min: 22, max: 30 };
const TRACK_H = 14;
const SIDE = 18; // the L and R either side
const CENTRE_MS = 120;

function knobWidth(w: number): number {
  "worklet";
  return Math.max(KNOB_W.min, Math.min(KNOB_W.max, Math.round(w * KNOB_SHARE)));
}

// The deflection for the thumb at `x` along a track `w` wide, −1..1.
function deflection(x: number, w: number): number {
  "worklet";
  const half = Math.max(1, (w - knobWidth(w)) / 2);
  return Math.max(-1, Math.min(1, (x - w / 2) / half));
}

export default function RudderSlider({ width, height, onChange, tactile = false, joystick }: Props) {
  const trackW = Math.max(60, width - 2 * SIDE);
  const v = useSharedValue(0);
  const emit = useCallback((d: number) => onChange(d), [onChange]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((e) => {
          "worklet";
          const d = deflection(e.x, trackW);
          if (tactile) scheduleOnRN(knobTick);
          v.set(d);
          scheduleOnRN(emit, d);
        })
        .onUpdate((e) => {
          "worklet";
          const d = deflection(e.x, trackW);
          if (d === v.get()) return;
          if (tactile && stickLandmark(v.get(), d)) scheduleOnRN(detent, Math.abs(d) === 1);
          v.set(d);
          scheduleOnRN(emit, d);
        })
        .onFinalize(() => {
          "worklet";
          v.set(withTiming(0, { duration: CENTRE_MS }));
          scheduleOnRN(emit, 0);
        }),
    [trackW, emit, v, tactile]
  );

  const knobW = knobWidth(trackW);
  const reach = (trackW - knobW) / 2;
  const grips = knobW >= 30 ? 4 : 2;
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: (v.get() || (joystick?.get() ?? 0)) * reach }] }));
  const knobH = Math.max(KNOB_H.min, Math.min(KNOB_H.max, height - 20));
  const touchH = knobH + 4;
  const captionH = Math.max(0, height - touchH + 6);

  return (
    <View style={{ width, height }} accessible accessibilityLabel="Rudder pedals: slide left or right, let go to centre">
      {captionH >= 10 && (
        <Text style={[styles.caption, { height: captionH, fontSize: Math.min(13, captionH - 1) }]}>RUDDER</Text>
      )}
      <View style={styles.row}>
        <Text style={styles.side}>L</Text>
        <GestureDetector gesture={pan}>
          {/* A taller touch area than the track, easy to catch. */}
          <View style={[styles.touch, { width: trackW, height: touchH }]}>
            <View style={[styles.track, { width: trackW }]}>
              <View style={styles.centre} />
            </View>
            <Animated.View style={[MOVING, styles.knob, KNOB_FACE, { width: knobW, height: knobH }, knob]}>
              {Array.from({ length: grips }, (_, i) => (
                <View key={i} style={[styles.grip, { height: knobH - 10 }]} />
              ))}
            </Animated.View>
          </View>
        </GestureDetector>
        <Text style={styles.side}>R</Text>
      </View>
    </View>
  );
}

// Since 21 Dec 2026 (the three-dimensional cockpit): the track sunk in the pedestal,
// the knob a block of brushed metal with grip ridges, standing on it.
const KNOB_FACE = gradient(`linear-gradient(180deg, ${COCKPIT.knobTop} 0%, ${COCKPIT.knobBottom} 100%)`);

const styles = StyleSheet.create({
  caption: {
    color: UI.text,
    fontFamily: PFD_FONT_BOLD,
    textAlign: "center",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -6,
  },
  side: {
    width: SIDE,
    color: UI.text,
    fontFamily: PFD_FONT,
    fontSize: 12,
    textAlign: "center",
  },
  touch: {
    justifyContent: "center",
    alignItems: "center",
  },
  track: {
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    backgroundColor: COCKPIT.track,
    borderWidth: 1,
    borderColor: COCKPIT.shadow,
    borderBottomColor: COCKPIT.lit,
    boxShadow: "inset 0px 3px 4px rgba(0, 0, 0, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  centre: {
    width: 2,
    height: TRACK_H - 4,
    backgroundColor: UI.stickGuide,
  },
  knob: {
    position: "absolute",
    borderRadius: 7,
    backgroundColor: COCKPIT.knobTop,
    borderWidth: 1,
    borderColor: UI.knobEdge,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    boxShadow: `0px 3px 5px ${COCKPIT.shadow}, inset 0px 1px 0px rgba(255, 255, 255, 0.8)`,
  },
  grip: {
    width: 2,
    borderRadius: 1,
    backgroundColor: COCKPIT.knobGrip,
  },
});
