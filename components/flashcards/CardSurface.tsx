// A flashcard's surface: the app's solid dark card (INK) with a fine rim
// and a deep soft shadow, so each stands off the ones behind it. The shadow
// sits on an outer view, the clipping on an inner one (a clip on the
// shadow's view would cut it).
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { INK } from "@/components/flightgame/theme";

import { CARD, cardShadow } from "./look";

export default function CardSurface({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  return (
    <View style={[styles.shadow, style]}>
      <View style={styles.clip}>{children}</View>
      <View pointerEvents="none" style={styles.rim} />
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: CARD.radius,
    borderCurve: "continuous",
    boxShadow: cardShadow,
    backgroundColor: INK.card,
  },
  clip: {
    flex: 1,
    borderRadius: CARD.radius,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  rim: {
    ...StyleSheet.absoluteFill,
    borderRadius: CARD.radius,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK.edge,
  },
});
