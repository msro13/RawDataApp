// The tilt control's buttons, beside the thrust quadrant in landscape on a
// phone or an iPad (tilt.ts): which control flies (TILT, or STICK for the
// on-screen sidestick; a tap changes it, and the choice is kept for the
// next flight, landscapeControl.ts), CENTRE to take neutral from how the
// device is held now, and a small square showing the input, a dot round
// its crosshair (pulled, it goes down, as the PFD's stick indicator). In a
// short column (a phone's landscape, under the FCU's strip) the square is
// smaller, and left out where even its smallest would not fit: the buttons
// come first (28 Nov 2026: taller than the column, the panel ran up under
// the FCU's strip and hid TILT). Flying by tilt, with no sidestick on the
// screen, the sidestick's red takeover pushbutton is here (1 Dec 2026: the
// TCAS drill's AP OFF).
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { COLORS, PFD_FONT, UI } from "@/components/flightgame/theme";

import type { SidestickValue } from "./Sidestick";

const DOT = 10;
const BUTTON_H = 34;
// One button's height: the panel flying by the stick (only TILT/STICK).
export const TILT_BUTTON_H = BUTTON_H;
const GAP = 8;
const MIN_BOX = 28;

type Props = {
  width: number;
  height?: number; // the most it may take; unset, the square is the width's
  tilt: boolean; // tilt flies (else the stick)
  stick: SharedValue<SidestickValue>;
  onMode: () => void;
  onCentre: () => void;
  onTakeover?: () => void; // the autopilot off, as the sidestick's pushbutton
};

export default function TiltPanel({ width, height, tilt, stick, onMode, onCentre, onTakeover }: Props) {
  const takeover = tilt && onTakeover !== undefined;
  const room = height === undefined ? Infinity : height - (takeover ? 3 : 2) * BUTTON_H - (takeover ? 3 : 2) * GAP;
  const box = Math.max(MIN_BOX, Math.min(width - 12, room));
  const showBox = room >= MIN_BOX;
  const reach = (box - DOT) / 2 - 2;
  const dot = useAnimatedStyle(() => ({
    transform: [{ translateX: stick.value.x * reach }, { translateY: stick.value.y * reach }],
  }));
  return (
    <View style={[styles.column, { width }]}>
      <Pressable
        onPress={onMode}
        accessibilityRole="button"
        accessibilityLabel={tilt ? "Flying by tilt. Switch to the on-screen stick" : "Flying by the on-screen stick. Switch to tilt"}
        style={({ pressed }) => [styles.button, tilt && styles.on, pressed && styles.pressed]}
      >
        <Text style={[styles.label, tilt && styles.labelOn]}>{tilt ? "TILT" : "STICK"}</Text>
      </Pressable>
      {tilt && (
        <>
          <Pressable
            onPress={onCentre}
            accessibilityRole="button"
            accessibilityLabel="Centre the tilt: neutral is how you hold the device now"
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text style={styles.label}>CENTRE</Text>
          </Pressable>
          {takeover && (
            <Pressable
              onPress={onTakeover}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Autopilot disconnect"
              style={({ pressed }) => [styles.takeover, pressed && styles.takeoverPressed]}
            />
          )}
          {showBox && (
            <View style={[styles.box, { width: box, height: box }]} accessible={false}>
              <View style={[styles.cross, { width: box - 8, height: 1 }]} />
              <View style={[styles.cross, { width: 1, height: box - 8 }]} />
              <Animated.View style={[styles.dot, dot]} />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    justifyContent: "center",
    alignItems: "center",
    gap: GAP,
  },
  button: {
    alignSelf: "stretch",
    marginHorizontal: 6,
    height: BUTTON_H,
    borderRadius: BUTTON_H / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: UI.barGlass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.glassEdge,
  },
  on: {
    borderColor: COLORS.green,
  },
  pressed: {
    backgroundColor: UI.glassPressed,
  },
  label: {
    color: UI.text,
    fontFamily: PFD_FONT,
    fontSize: 12,
  },
  labelOn: {
    color: COLORS.green,
  },
  takeover: {
    width: BUTTON_H,
    height: BUTTON_H,
    borderRadius: BUTTON_H / 2,
    backgroundColor: UI.takeover,
    borderWidth: 2,
    borderColor: UI.glassEdge,
  },
  takeoverPressed: {
    transform: [{ scale: 0.92 }],
  },
  box: {
    borderRadius: 8,
    backgroundColor: UI.barGlass,
    alignItems: "center",
    justifyContent: "center",
  },
  cross: {
    position: "absolute",
    backgroundColor: UI.stickGuide,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: COLORS.green,
  },
});
