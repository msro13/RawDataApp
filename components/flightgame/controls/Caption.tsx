// A pedestal lever's position in words, under the lever: what its small
// printed marks say, readable at a glance. It is part of the lever's touch
// area, so it also gives the thumb more to grab.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { PFD_FONT_BOLD, UI } from "@/components/flightgame/theme";

export const CAPTION_H = 20; // dp, with the gap above it

export default function Caption({ text, color }: { text: string; color: string }) {
  return (
    <View style={styles.wrap} pointerEvents="none">
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: CAPTION_H - 4,
    marginTop: 4,
    alignSelf: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderRadius: 4,
    backgroundColor: UI.caption,
  },
  text: {
    fontFamily: PFD_FONT_BOLD,
    fontSize: 11,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
});
