import React, { useCallback, useMemo } from "react";
import { Image, Platform, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { PULL_TARGET } from "../landing/lesson";
import { detent, knobTick } from "../haptics";
import { stickLandmark } from "./a320ControlFeel";
import { MOVING } from "@/components/flightgame/pfd/live";
import { COCKPIT, UI } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";

export type SidestickValue = {
  x: number;
  y: number;
};

type Props = {
  tactile?: boolean;
  highlight?: boolean;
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
  // The sensitivity setting: the thumb travel to the stop, as a multiple
  // of the normal one (controls/sensitivity.ts).
  travelScale?: number;
  // The sidestick's takeover pushbutton (the autopilot's instinctive
  // disconnect, red on the stick's top), drawn in the panel's top left
  // corner, out of the stick's touch area so a tap on it never moves the
  // stick.
  onTakeover?: () => void;
  // A computer's joystick (useJoystick.ts): the drawn stick follows it while
  // no thumb is on it.
  joystick?: SharedValue<SidestickValue>;
};

// The takeover pushbutton: its size and its inset from the panel's corner.
const TAKEOVER = 30;
const TAKEOVER_INSET = 8;

// Thumb travel (dp) from neutral to the stop on each axis, measured from
// where the thumb lands. It is fixed, not a share of the touch area: with a
// travel of half the panel, a thumb landing off-centre ran out of panel (or
// screen) before the stop. Fine control near neutral comes from the flight
// model's stick shaping (stickExpo). A small area shortens it to fit.
const TRAVEL = 64;
const MIN_TRAVEL = 32;
const REACH = 0.85; // largest share of the half area

// The stick art's half width and half height, of the knob's box (the image,
// 600 × 780 with the stick in 105–504 × 22–749, drawn contained in a square).
const KNOB_HALF_W = (504 - 105) / 2 / 780;
const KNOB_HALF_H = (749 - 22) / 2 / 780;
const EDGE = 6; // dp left between the knob at the stop and the panel's edge
const GUIDE_INSET = 14; // the crosshair's ends from the panel's edges

// Where neutral is on one axis, for the thumb at `at`: past the stop it
// follows the thumb, so moving back comes off the stop at once, with no dead
// travel.
function follow(origin: number, at: number, travel: number): number {
  "worklet";
  return Math.max(at - travel, Math.min(at + travel, origin));
}

function Sidestick({ highlight, size, zoneWidth, zoneHeight, onChange, knobMax = 88, panel = false, travelScale = 1, onTakeover, tactile = false, joystick }: Props) {
  // The stick moves on the UI thread, so the knob follows the thumb even
  // while the JS thread runs the simulation and draws the displays; the
  // model gets each new deflection. Released, it springs back to neutral.
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const ox = useSharedValue(0);
  const oy = useSharedValue(0);
  const travel = (zone: number | undefined) =>
    Math.max(Math.min(TRAVEL, ((zone ?? size) / 2) * REACH), MIN_TRAVEL) * travelScale;
  const tx = travel(zoneWidth);
  const ty = travel(zoneHeight);
  const emit = useCallback((sx: number, sy: number) => onChange({ x: sx, y: sy }), [onChange]);

  // Gesture handler (not PanResponder) so the stick and thrust lever can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin(() => {
          "worklet";
          if (tactile) scheduleOnRN(knobTick);
          ox.set(0);
          oy.set(0);
        })
        .onUpdate((e) => {
          "worklet";
          ox.set(follow(ox.get(), e.translationX, tx));
          oy.set(follow(oy.get(), e.translationY, ty));
          const nx = (e.translationX - ox.get()) / tx;
          const ny = (e.translationY - oy.get()) / ty;
          if (nx === x.get() && ny === y.get()) return;
          if (tactile && (stickLandmark(x.get(), nx) || stickLandmark(y.get(), ny))) {
            scheduleOnRN(detent, Math.abs(nx) === 1 || Math.abs(ny) === 1);
          }
          x.set(nx);
          y.set(ny);
          scheduleOnRN(emit, nx, ny);
        })
        .onFinalize(() => {
          "worklet";
          x.set(0);
          y.set(0);
          scheduleOnRN(emit, 0, 0);
        }),
    [tx, ty, emit, x, y, ox, oy, tactile]
  );

  const knobSize = Math.max(56, Math.min(knobMax, size * 0.46));
  // How far the knob is drawn from the centre at the stop: in the well, a
  // share of the well; on a panel, to its edges on each axis, so full
  // deflection reads as full (the stick art fills KNOB_HALF of its box).
  const reach = (zone: number | undefined, half: number) =>
    panel ? Math.max(0, (zone ?? size) / 2 - knobSize * half - EDGE) : size * 0.4;
  const offX = reach(zoneWidth, KNOB_HALF_W);
  const offY = reach(zoneHeight, KNOB_HALF_H);
  const knobStyle = useAnimatedStyle(() => {
    const held = x.get() !== 0 || y.get() !== 0;
    const joy = held ? undefined : joystick?.get();
    return { transform: [{ translateX: (joy ? joy.x : x.get()) * offX }, { translateY: (joy ? joy.y : y.get()) * offY }] };
  });

  const stick = (
    <GestureDetector gesture={pan}>
      <View style={[styles.zone, { width: zoneWidth ?? size, height: zoneHeight ?? size }]}>
        {panel ? (
          // Neutral marked by a crosshair and a ring, the knob's rest.
          <View style={styles.panel}>
            <View style={[styles.guide, { width: (zoneWidth ?? size) - 2 * GUIDE_INSET, height: StyleSheet.hairlineWidth * 2 }]} />
            <View style={[styles.guide, { height: (zoneHeight ?? size) - 2 * GUIDE_INSET, width: StyleSheet.hairlineWidth * 2 }]} />
            <View style={[styles.ring, { width: knobSize * 1.25, height: knobSize * 1.25 }]} />
          </View>
        ) : (
          <View style={[styles.well, WELL, { width: size * 0.84, height: size * 0.84 }]} />
        )}
        <Animated.View style={[MOVING, styles.knob, { width: knobSize, height: knobSize }, knobStyle]}>
          <Image
            source={require("@/components/flightgame/controls/sidestick_rubber.png")}
            style={{ width: "100%", height: "100%", resizeMode: "contain" }}
          />
        </Animated.View>
        {highlight && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.highlight]}>
            <View style={[styles.target, { transform: [{ translateY: PULL_TARGET * offY }] }]} />
          </View>
        )}
      </View>
    </GestureDetector>
  );
  if (!onTakeover) return stick;
  // A sibling over the stick's area, not inside it: its touches never reach
  // the stick's pan.
  return (
    <View>
      {stick}
      <Pressable
        onPress={onTakeover}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Autopilot disconnect"
        style={({ pressed }) => [styles.takeover, TAKEOVER_FACE, pressed && styles.takeoverPressed]}
      />
    </View>
  );
}

// The stick's well in the side console: a recessed disc, lit from above;
// the cockpit's slate since 21 Dec 2026 (COCKPIT).
const WELL = {
  backgroundColor: "#2a323d",
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "radial-gradient(circle at 50% 42%, #161b22 0%, #212832 48%, #2e3742 78%, #3c4756 100%)",
  boxShadow: "inset 0px 4px 9px rgba(0, 0, 0, 0.7), 0px 1px 0px rgba(255, 255, 255, 0.14)",
} as ViewStyle;
// The takeover pushbutton's red dome, lit from the top left.
const TAKEOVER_FACE = gradient(
  `radial-gradient(circle at 38% 32%, ${COCKPIT.takeoverTop} 0%, ${UI.takeover} 45%, ${COCKPIT.takeoverBottom} 100%)`
);

const styles = StyleSheet.create({
  highlight: { borderWidth: 3, borderColor: "#78E5FF", borderRadius: 10, justifyContent: "center" },
  target: { backgroundColor: "#78E5FF", height: 2, marginHorizontal: 8 },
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
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: "rgba(0, 0, 0, 0.18)", // recessed in its module (14 Dec 2026)
    boxShadow: "inset 0px 3px 8px rgba(0, 0, 0, 0.55), 0px 1px 0px rgba(255, 255, 255, 0.08)",
  },
  guide: {
    position: "absolute",
    backgroundColor: UI.stickGuide,
  },
  ring: {
    position: "absolute",
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: UI.stickGuide,
  },
  knob: {
    alignItems: "center",
    justifyContent: "center",
  },
  takeover: {
    position: "absolute",
    top: TAKEOVER_INSET,
    left: TAKEOVER_INSET,
    width: TAKEOVER,
    height: TAKEOVER,
    borderRadius: TAKEOVER / 2,
    backgroundColor: UI.takeover,
    borderWidth: 2,
    borderColor: UI.takeoverRim,
    // Standing proud of the panel in its rim.
    boxShadow: "0px 3px 5px rgba(0, 0, 0, 0.6), 0px 0px 0px 3px rgba(20, 22, 25, 0.9), inset 0px -2px 3px rgba(0, 0, 0, 0.35)",
  },
  takeoverPressed: {
    transform: [{ scale: 0.92 }],
    opacity: 0.8,
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(Sidestick);
