// The app's pieces that are not a page of cards (those are
// components/tester/Sheet.tsx and Cards.tsx): the buttons, a screen with its
// bar, the footer over a hairline and a rating's dot. The rule for the look
// is over INK in theme.ts.
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { useHydrated } from "@/components/ui/useHydrated";

// The buttons: the app's own on the web and Android, SwiftUI's on iOS.
export { Chip, Chips, PillButton, RoundButton, TextLink } from "./Buttons";

// A modal screen whose content is not one scrolling page (Sheet is, in
// components/tester): its bar (back on the left, anything in the middle,
// close on the right, where every sheet has it), then the content, which has
// icons, so it waits for useHydrated on the web.
export function InkScreen({ left, center, right, children }: { left?: React.ReactNode; center?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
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
        <View style={[styles.barSide, styles.barEnd]}>{hydrated ? right : null}</View>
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
  barEnd: {
    alignItems: "flex-end",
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
