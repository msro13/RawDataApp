// The GPWS pushbutton's lights (the terrain drills, decided 8 Dec 2026, the
// user): on the A320 a pushbutton left of each PFD, GPWS lit red for the
// terrain alerts and modes 1 to 4, G/S lit amber for mode 5's GLIDE SLOPE
// (FlyByWire's A32NX documentation; some installations differ). Drawn over
// the windshield under the game's bar while a terrain drill runs, with
// TERRAIN AHEAD as the ND shows it in the look-ahead's alert.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { GPWS_PB, PFD_FONT_BOLD, RADIUS, SPACING } from "@/components/flightgame/theme";

export default function GpwsLight({ lit, terrain }: { lit: "GPWS" | "G/S" | null; terrain: "WARNING" | "CAUTION" | null }) {
  return (
    <View style={styles.row} pointerEvents="none" accessibilityLabel={lit ? `${lit} light on` : "GPWS lights off"}>
      <View style={styles.pb}>
        <Text style={[styles.legend, { color: lit === "GPWS" ? GPWS_PB.red : GPWS_PB.off }]}>GPWS</Text>
        <Text style={[styles.legend, { color: lit === "G/S" ? GPWS_PB.amber : GPWS_PB.off }]}>G/S</Text>
      </View>
      {terrain && (
        <Text style={[styles.terrain, { color: terrain === "WARNING" ? GPWS_PB.red : GPWS_PB.amber }]}>
          {terrain === "WARNING" ? "TERRAIN AHEAD\nPULL UP" : "TERRAIN AHEAD"}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  pb: {
    width: 46,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: GPWS_PB.faceEdge,
    backgroundColor: GPWS_PB.face,
    alignItems: "center",
  },
  legend: {
    fontFamily: PFD_FONT_BOLD,
    fontSize: 11,
    lineHeight: 14,
  },
  terrain: {
    fontFamily: PFD_FONT_BOLD,
    fontSize: 13,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: SPACING.xs,
    borderRadius: RADIUS.sm,
    overflow: "hidden",
  },
});
