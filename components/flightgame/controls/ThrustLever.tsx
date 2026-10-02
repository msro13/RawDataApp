import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, Image } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { A350_900 } from "@/sim/aircraft/profiles/a350-900";

type Props = {
  width: number;
  height: number;
  onChange: (t: number) => void;
  initial?: number;
};

// Airbus-style detents. The lever sticks to a detent when dragged close to
// it, with a haptic click.
const DETENTS = [
  { value: 0, label: "IDLE" },
  { value: A350_900.leverCl, label: "CL" },
  { value: A350_900.leverMct, label: "MCT" },
  { value: 1, label: "TOGA" },
];
const DETENT_CAPTURE = 0.03;

function snapToDetent(v: number): number {
  for (const d of DETENTS) {
    if (Math.abs(v - d.value) < DETENT_CAPTURE) return d.value;
  }
  return v;
}

export default function ThrustLever({
  width,
  height,
  onChange,
  initial = 0,
}: Props) {
  const [thrust, setThrust] = useState<number>(initial);

  const thrustRef = useRef(initial);
  const startRef = useRef(initial);
  const heightRef = useRef(height);
  heightRef.current = height;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Gesture handler (not PanResponder) so the lever and sidestick can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => {
          startRef.current = thrustRef.current;
        })
        .onUpdate((e) => {
          const delta = -e.translationY / Math.max(heightRef.current, 1);
          const raw = Math.max(0, Math.min(1, startRef.current + delta));
          const next = snapToDetent(raw);
          const prev = thrustRef.current;
          if (
            next !== prev &&
            DETENTS.some((d) => d.value === next)
          ) {
            Haptics.selectionAsync().catch(() => {});
          }
          thrustRef.current = next;
          setThrust(next);
          onChangeRef.current(next);
        }),
    []
  );

  const travel = height - 56;
  const leverY = (1 - thrust) * travel;

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.zone, { width, height }]}>
        <View style={styles.track} />
        {DETENTS.map((d) => {
          const top = (1 - d.value) * travel + 24;
          return (
            <React.Fragment key={d.label}>
              <View style={[styles.detent, { top }]} />
              <Text style={[styles.detentLabel, { top: top - 6 }]}>
                {d.label}
              </Text>
            </React.Fragment>
          );
        })}
        <View style={[styles.lever, { top: leverY }]}>
          <View style={styles.leverHandle}>
            <Image
              source={require("@/components/flightgame/controls/thrust.png")}
              style={{ width: "100%", height: "100%", resizeMode: "contain" }}
            />
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  zone: {
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 12,
    backgroundColor: "transparent",
  },
  track: {
    position: "absolute",
    top: 24,
    bottom: 24,
    width: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  detent: {
    position: "absolute",
    width: 24,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  detentLabel: {
    position: "absolute",
    left: 2,
    color: "rgba(255,255,255,0.6)",
    fontSize: 9,
    fontFamily: "Courier",
    fontWeight: "700",
  },
  lever: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    width: 60,
    height: 56,
  },
  leverHandle: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
  },
});
