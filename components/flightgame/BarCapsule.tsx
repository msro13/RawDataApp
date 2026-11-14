// A dark capsule in the game's top bar, behind what is read over the
// windshield's sky: the runway and the wind, the page dots (decided 14 Nov
// 2026, from the design critique: the bar's grey text on the sky had a
// contrast of 1.1:1). (iOS: Liquid Glass, BarCapsule.ios.tsx.)
import React from "react";
import { StyleSheet, View } from "react-native";

import { UI } from "@/components/flightgame/theme";

import type { BarCapsuleProps } from "./BarCapsule.types";

export default function BarCapsule({ height, style, children }: BarCapsuleProps) {
  return <View style={[styles.capsule, { height, borderRadius: height / 2 }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  capsule: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.barGlass,
    borderWidth: 1,
    borderColor: UI.glassEdge,
  },
});
