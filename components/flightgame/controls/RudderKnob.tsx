// The rudder as a knob, in the 3D cockpit between the thrust levers and the
// stick (23 Dec 2026, the user, with a picture of the knob: tap it and
// slide left or right to decrab in a crosswind; the 2D panel keeps its
// slider, RudderSlider.tsx). The slide is measured from where the thumb
// lands and may run on past the knob (rudderTravel.ts); the grip turns with
// it. Let go, it springs back to the centre, as pedals do. The model gets
// each new deflection, −1..1, right + (Inputs.rudder).
//
// The grip turns on the UI thread (a worklet), so it follows the thumb while
// the JS thread runs the simulation. Its pictures: scripts/knob/render.mjs.
import React, { useCallback, useMemo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { MOVING } from "@/components/flightgame/pfd/live";
import { PFD_FONT, UI } from "@/components/flightgame/theme";

import { detent, knobTick } from "../haptics";
import { stickLandmark } from "./a320ControlFeel";
import { KNOB_TURN_DEG, rudderAt, rudderOrigin } from "./rudderTravel";

const disc = require("@/assets/pedestal/rudder_knob.png");
const grip = require("@/assets/pedestal/rudder_grip.png");

export const KNOB_PANEL_W = 60;
export const KNOB_PANEL_H = 88;
const KNOB = 52;
const CENTRE_MS = 120;
const SLOP = { left: 2, right: 2, top: 12, bottom: 12 };

// `joystick`: a computer's, the knob following it when let go.
function RudderKnob({ onChange, joystick }: { onChange: (v: number) => void; joystick?: SharedValue<number> }) {
  const v = useSharedValue(0);
  const origin = useSharedValue(0);
  const emit = useCallback((d: number) => onChange(d), [onChange]);

  // Gesture handler, as the levers and the stick: all held at once.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .hitSlop(SLOP)
        .onBegin(() => {
          "worklet";
          origin.set(0);
          scheduleOnRN(knobTick);
        })
        .onUpdate((e) => {
          "worklet";
          origin.set(rudderOrigin(origin.get(), e.translationX));
          const d = rudderAt(origin.get(), e.translationX);
          if (d === v.get()) return;
          if (stickLandmark(v.get(), d)) scheduleOnRN(detent, Math.abs(d) === 1);
          v.set(d);
          scheduleOnRN(emit, d);
        })
        .onFinalize(() => {
          "worklet";
          v.set(withTiming(0, { duration: CENTRE_MS }));
          scheduleOnRN(emit, 0);
        }),
    [emit, origin, v]
  );

  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${(v.get() || (joystick?.get() ?? 0)) * KNOB_TURN_DEG}deg` }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.panel} accessible accessibilityLabel="Rudder: slide left or right, let go to centre">
        <Text style={styles.caption} numberOfLines={1} adjustsFontSizeToFit>RUDDER</Text>
        <View style={styles.sides}>
          <Text style={styles.side}>L</Text>
          <Text style={styles.side}>R</Text>
        </View>
        <View style={styles.knob}>
          <Image source={disc} style={styles.art} />
          <Animated.View style={[MOVING, StyleSheet.absoluteFill, turn]}>
            <Image source={grip} style={styles.art} />
          </Animated.View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: KNOB_PANEL_W,
    height: KNOB_PANEL_H,
    borderRadius: 14,
    backgroundColor: UI.caption,
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 5,
    paddingBottom: 6,
  },
  caption: { color: UI.text, fontFamily: PFD_FONT, fontSize: 10, lineHeight: 12, width: KNOB_PANEL_W - 8, textAlign: "center" },
  sides: { position: "absolute", top: 18, left: 6, right: 6, flexDirection: "row", justifyContent: "space-between" },
  side: { color: UI.text, fontFamily: PFD_FONT, fontSize: 10, lineHeight: 12 },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.5)" },
  art: { width: KNOB, height: KNOB },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(RudderKnob);
