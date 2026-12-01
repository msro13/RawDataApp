// A dashboard tab's page: a dark sheet with large rounded top corners over
// black, below the status bar, its large title and round buttons on the
// first line (after the user's screenshot of a dark app, 12 Nov 2026).
// It scrolls inside the sheet and keeps clear of the floating tab bar.
// `modal`: the same page in a modal sheet (Profile), which brings its own
// rounded edge. `fill`: the content grows to the sheet's height, so a child
// with flex can place things down it (the sign-in sheet's buttons).
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME, SPACING } from "@/components/flightgame/theme";
import { useHydrated } from "@/components/ui/useHydrated";

const TAB_BAR_ROOM = 110; // under the last card: the Liquid Glass tab bar floats there
// The web's floating tab bar (app/(tabs)/_layout.web.tsx): 20 pt up from
// the foot, 66 pt high. iOS counts its own tab bar in the safe area's
// bottom inset; the web's is drawn over the page.
export const WEB_TAB_BAR = 86;

export default function Sheet({
  title,
  right,
  modal,
  fill,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  modal?: boolean;
  fill?: boolean;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated(); // the content has icons: see useHydrated
  // An iOS modal sheet starts below the status bar; elsewhere a modal is
  // the whole screen.
  const top = modal ? (Platform.OS === "ios" ? 0 : insets.top) : insets.top + SPACING.sm;
  return (
    <View style={[styles.backdrop, modal && styles.modalBackdrop, { paddingTop: top }]}>
      <View style={[styles.sheet, modal && styles.modalSheet]}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, fill && styles.fill, { paddingBottom: insets.bottom + (modal ? SPACING.xl : TAB_BAR_ROOM) }]}>
          <SheetHeader title={title} right={hydrated ? right : null} />
          {hydrated ? children : null}
        </ScrollView>
      </View>
    </View>
  );
}

// A modal sheet's Done, at its title's right (one for every modal sheet
// since 1 Dec 2026: each had its own copy).
export function DoneButton({ onPress, label = "Done" }: { onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>{label}</Text>
    </Pressable>
  );
}

// A page's first line: its large title and round buttons (also Home's
// draggable sheet, components/home/DetentSheet.tsx).
export function SheetHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

// The page's padding, shared with Home's draggable sheet.
export const SHEET_CONTENT = {
  paddingHorizontal: 20,
  paddingTop: 24,
  gap: SPACING.md,
  maxWidth: 720,
  tabBarRoom: TAB_BAR_ROOM,
} as const;

const styles = StyleSheet.create({
  done: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  doneText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
  },
  backdrop: {
    flex: 1,
    backgroundColor: HOME.backdrop,
  },
  modalBackdrop: {
    backgroundColor: HOME.sheet,
  },
  modalSheet: {
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  sheet: {
    flex: 1,
    backgroundColor: HOME.sheet,
    borderTopLeftRadius: HOME.sheetRadius,
    borderTopRightRadius: HOME.sheetRadius,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: SPACING.md,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  fill: {
    flexGrow: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
    minHeight: 56,
  },
  title: {
    flex: 1,
    color: HOME.text,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  right: {
    flexDirection: "row",
    gap: SPACING.md,
  },
});
