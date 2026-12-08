// A flashcard's glass: a blur of what lies behind it, the tint's light
// falling from its top left, a sheen along the top edge, a fine bright rim
// and a deep soft shadow. With Reduce Transparency on, a solid card. The
// shadow sits on an outer view, the clipping on an inner one (a clip on
// the shadow's view would cut it).
import React from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";

import { useReduceTransparency } from "@/components/ios/Glass";
import { HOME } from "@/components/flightgame/theme";

import { CARD, cardGlass, cardShadow, cardSheen } from "./look";

export default function CardSurface({
  tint,
  style,
  children,
}: {
  tint: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const solid = useReduceTransparency();
  return (
    <View style={[styles.shadow, style]}>
      <View style={styles.clip}>
        {solid ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: HOME.card }]} />
        ) : (
          // Android's blur is costly and experimental: the tint alone there.
          Platform.OS !== "android" && <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
        )}
        {!solid && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { experimental_backgroundImage: cardGlass(tint) }]} />}
        {!solid && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { experimental_backgroundImage: cardSheen }]} />}
        {children}
      </View>
      <View pointerEvents="none" style={styles.rim} />
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: CARD.radius,
    borderCurve: "continuous",
    boxShadow: cardShadow,
    backgroundColor: "rgba(10, 30, 43, 0.6)",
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
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    borderTopColor: "rgba(255, 255, 255, 0.3)",
  },
});
