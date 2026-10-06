// Landing gear lever, from the A350 cockpit poster: the L/G placard with
// the wheel-shaped knob, up or down. The DOWN arrow holds the red arrow light
// (L/G GEAR NOT DOWN). Tap the placard to move the lever, or drag it up or
// down. GearLights is the LDG GEAR indicator: green ▼ down and locked, red
// UNLK in transit.
import React, { useMemo, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import PosterPart, { type Art } from "./PosterPart";

type Props = {
  width: number;
  height: number;
  down: boolean; // lever position
  warning: boolean; // L/G GEAR NOT DOWN
  onChange: (down: boolean) => void;
};

const DRAG_PX = 8;
const RED_LIT = "#ff3b30";
// Poster pixels on the canvas (the poster draws the lever down): the knob
// moves up by KNOB_UP; the shaft shows only with the lever down. ARROW is the
// black inside of the DOWN arrow: shaft x0, x1, y0, y1, then the head.
const ART: Art = { w: 264, h: 462, frame: [14, 22, 246, 452] };
const KNOB_UP = -180;
const ARROW = { shaft: [165, 177, 289, 336], head: [159, 183, 334, 355] };
const plate = require("@/assets/pedestal/gear_plate.png");
const knob = require("@/assets/pedestal/gear_knob.png");
const shaft = require("@/assets/pedestal/gear_shaft.png");

function GearLever({ width, height, down, warning, onChange }: Props) {
  const downRef = useRef(down);
  downRef.current = down;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .hitSlop(8)
        .onEnd((e) => {
          const next =
            e.translationY > DRAG_PX ? true : e.translationY < -DRAG_PX ? false : !downRef.current;
          if (next === downRef.current) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onChangeRef.current(next);
        }),
    []
  );

  const parts = down
    ? [{ source: shaft, shift: 0 }, { source: knob, shift: 0 }]
    : [{ source: knob, shift: KNOB_UP }];

  return (
    <GestureDetector gesture={pan}>
      <PosterPart width={width} height={height} art={ART} plate={plate} parts={parts}>
        {({ s, left, top }) => {
          if (!warning) return null;
          const [sx0, sx1, sy0, sy1] = ARROW.shaft;
          const [hx0, hx1, hy0, hy1] = ARROW.head;
          return (
            <>
              <View
                style={[
                  styles.light,
                  { left: left + sx0 * s, top: top + sy0 * s, width: (sx1 - sx0) * s, height: (sy1 - sy0) * s },
                ]}
              />
              <View
                style={[
                  styles.head,
                  {
                    left: left + hx0 * s,
                    top: top + hy0 * s,
                    borderLeftWidth: ((hx1 - hx0) / 2) * s,
                    borderRightWidth: ((hx1 - hx0) / 2) * s,
                    borderTopWidth: (hy1 - hy0) * s,
                  },
                ]}
              />
            </>
          );
        }}
      </PosterPart>
    </GestureDetector>
  );
}

export function GearLights({ width, gearPos }: { width: number; gearPos: number }) {
  const locked = gearPos >= 1;
  const unlocked = gearPos > 0 && gearPos < 1;
  const unitW = Math.min(22, (width - 8) / 3);
  const unitH = unitW * 1.25;
  const font = Math.max(6, unitW * 0.3);
  return (
    <View style={styles.lights}>
      <Text style={[styles.caption, { fontSize: Math.max(7, font * 1.05) }]}>LDG GEAR</Text>
      <View style={styles.units}>
        {["L", "N", "R"].map((g) => (
          <View key={g} style={[styles.unit, { width: unitW, height: unitH }]}>
            <Text style={[styles.unlk, { fontSize: font, color: unlocked ? RED_LIT : "rgba(255,59,48,0.08)" }]}>UNLK</Text>
            <View
              style={[
                styles.tri,
                {
                  borderLeftWidth: unitW * 0.28,
                  borderRightWidth: unitW * 0.28,
                  borderTopWidth: unitH * 0.34,
                  borderTopColor: locked ? "#3fe05c" : "rgba(63,224,92,0.08)",
                },
              ]}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  light: {
    position: "absolute",
    backgroundColor: RED_LIT,
    boxShadow: "0px 0px 6px rgba(255, 59, 48, 0.95)",
  },
  head: {
    position: "absolute",
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: RED_LIT,
  },
  lights: {
    alignItems: "center",
  },
  caption: {
    color: "#f2f4f6",
    fontWeight: "800",
    marginBottom: 2,
    includeFontPadding: false,
  },
  units: {
    flexDirection: "row",
    gap: 3,
  },
  unit: {
    backgroundColor: "#0a0b0d",
    borderWidth: 1,
    borderColor: "#394049",
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  unlk: {
    fontWeight: "800",
    includeFontPadding: false,
  },
  tri: {
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(GearLever);
