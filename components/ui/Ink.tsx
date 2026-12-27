// The app's pieces in its black-and-white look (INK in theme.ts; the
// command interview's since 10 Dec 2026, from the user's reference
// screenshots, the whole app's since 11 Dec 2026): the screen on pure black
// with a round dark button at its top left, the big white pill (dark for a
// second choice beside it, small on a card over the cockpit), a grey link
// under it, the footer over a hairline, option chips, a rating's dot, and
// the glass labels laid over a picture.
import React from "react";
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { INK, SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { useHydrated } from "@/components/ui/useHydrated";

// The buttons: the app's own on the web and Android, SwiftUI's on iOS.
export { Chip, Chips, PillButton, RoundButton, TextLink } from "./Buttons";

type Icon = keyof typeof MaterialIcons.glyphMap;

// A modal screen on black: its bar (a round button on the left, anything
// in the middle), then the content. The content has icons, so it waits
// for useHydrated on the web.
export function InkScreen({ left, center, children }: { left?: React.ReactNode; center?: React.ReactNode; children: React.ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated();
  // An iOS modal sheet starts below the status bar; elsewhere a modal is
  // the whole screen (as components/tester/Sheet.tsx).
  const top = Platform.OS === "ios" ? SPACING.sm : insets.top + SPACING.sm;
  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <View style={styles.bar}>
        <View style={styles.barSide}>{hydrated ? left : null}</View>
        <View style={styles.barCenter}>{hydrated ? center : null}</View>
        <View style={styles.barSide} />
      </View>
      {hydrated ? children : <View style={styles.flex} />}
    </View>
  );
}

// What a colour says, beside white words: a rating, a verdict, a result.
export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

// The foot of the screen over a hairline: the pill, and a link under it.
export function Footer({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, SPACING.lg) }]}>{children}</View>;
}

// A label of frosted glass over a picture: dark on any device, as the
// picture under it is the same.
export function GlassLabel({ icon, text, style }: { icon: Icon; text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[glass.label, style]}>
      <BlurView style={[StyleSheet.absoluteFill, glass.blur]} intensity={40} tint="dark" />
      <MaterialIcons name={icon} size={20} color={INK.text} />
      <Text style={glass.text} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: INK.bg,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    paddingHorizontal: SPACING.lg,
  },
  barSide: {
    width: 52,
  },
  barCenter: {
    flex: 1,
    alignItems: "center",
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    gap: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: INK.edge,
    backgroundColor: INK.bg,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
}));

const glass = StyleSheet.create({
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    alignSelf: "flex-start",
    paddingHorizontal: SPACING.lg,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: INK.glass,
    borderWidth: 1,
    borderColor: INK.glassEdge,
  },
  blur: {
    borderRadius: 22, // the web's backdrop filter ignores its parent's clip
  },
  text: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "600",
  },
});
