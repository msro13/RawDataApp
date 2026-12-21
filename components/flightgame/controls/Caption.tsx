// A pedestal lever's position in words, under the lever: what its small
// printed marks say, readable at a glance. It is part of the lever's touch
// area, so it also gives the thumb more to grab.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { PFD_FONT_BOLD, UI } from "@/components/flightgame/theme";

import { captionFit } from "./captionFit";

export const CAPTION_H = 20; // dp, with the gap above it

export default function Caption({ text, color, width }: { text: string; color: string; width?: number }) {
  const fit = captionFit(text, width);
  return (
    <View style={[styles.wrap, { paddingHorizontal: fit.pad }, width !== undefined && { maxWidth: width }]} pointerEvents="none">
      <Text
        style={[styles.text, { color, fontSize: fit.fontSize, letterSpacing: fit.spacing }]}
        numberOfLines={1}
        // iOS's own fit, should a font measure wider than ADVANCE.
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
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
    borderRadius: 5,
    backgroundColor: UI.caption,
    // A lit window set in the plate (21 Dec 2026, the three-dimensional cockpit):
    // its rim catching the light, sunk a little.
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
    boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.6), inset 0px 2px 3px rgba(0, 0, 0, 0.7)",
  },
  text: {
    fontFamily: PFD_FONT_BOLD,
    includeFontPadding: false,
  },
});
