// A flashcard's surface: the app's solid card, black or white by its place
// in the deck (face.ts), with a fine rim and a deep soft shadow, so each
// stands off the ones behind it. The shadow sits on an outer view, the
// clipping on an inner one (a clip on the shadow's view would cut it).
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useColorScheme } from "@/components/ui/scheme";

import { useFace } from "./face";
import { CARD, cardShadow } from "./look";

export default function CardSurface({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const face = useFace();
  const scheme = useColorScheme();
  return (
    <View style={[styles.shadow, { backgroundColor: face.card, boxShadow: cardShadow[scheme] }, style]}>
      <View style={styles.clip}>{children}</View>
      <View pointerEvents="none" style={[styles.rim, { borderColor: face.edge }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: CARD.radius,
    borderCurve: "continuous",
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
  },
});
