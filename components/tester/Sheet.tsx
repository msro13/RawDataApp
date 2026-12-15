// A page of the app on black (INK): its large title and round buttons on
// the first line, its cards under it, scrolling. A dashboard tab's starts
// below the status bar and keeps clear of the floating tab bar.
// `modal`: a modal sheet's page (Profile, the Ranking), with a round close
// button at its top left that stays put (`onClose`), as the interview's.
// `fill`: the content grows to the page's height, so a child with flex can
// place things down it (the sign-in sheet's buttons).
//
// On Android the page shrinks by the keyboard's height (KeyboardSpacer), so
// a field low on it (the feedback's, a crew's code) can be scrolled into
// view over the keyboard; not a `fill` page: the sign-in sheet makes its
// own room (KeyboardRoom in AccountSheet.native.tsx).
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME, INK, SPACING } from "@/components/flightgame/theme";
import { TAB_BAR_ROOM } from "@/components/tabs/pill";
import { InkScreen, RoundButton } from "@/components/ui/Ink";
import KeyboardSpacer from "@/components/ui/KeyboardSpacer";
import { useHydrated } from "@/components/ui/useHydrated";

// Under the last card the tab bar floats: an iPhone counts its own in the
// safe area's bottom inset; the app's pill (the web's and an iPad's,
// components/tabs) is drawn over the page, within TAB_BAR_ROOM.

type SheetProps = {
  title: string;
  right?: React.ReactNode;
  fill?: boolean;
  children: React.ReactNode;
} & ({ modal: true; onClose: () => void } | { modal?: false; onClose?: undefined });

export default function Sheet({ title, right, modal, onClose, fill, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated(); // the content has icons: see useHydrated
  const page = (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        modal && styles.modalContent,
        fill && styles.fill,
        { paddingBottom: insets.bottom + (modal ? SPACING.xl : TAB_BAR_ROOM) },
      ]}>
      <SheetHeader title={title} right={hydrated ? right : null} />
      {hydrated ? children : null}
    </ScrollView>
  );
  const body =
    Platform.OS === "android" && !fill ? (
      <View style={styles.shrinks}>
        {page}
        <KeyboardSpacer />
      </View>
    ) : (
      page
    );
  if (modal) return <InkScreen left={<RoundButton icon="close" label="Close" onPress={onClose} />}>{body}</InkScreen>;
  return <View style={[styles.page, { paddingTop: insets.top + SPACING.sm }]}>{body}</View>;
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
  paddingHorizontal: INK.margin,
  paddingTop: 24,
  gap: SPACING.md,
  maxWidth: 720,
  tabBarRoom: TAB_BAR_ROOM,
} as const;

const styles = StyleSheet.create({
  shrinks: { flex: 1 },
  page: {
    flex: 1,
    backgroundColor: HOME.backdrop,
  },
  content: {
    paddingHorizontal: INK.margin,
    paddingTop: SPACING.lg,
    gap: SPACING.md,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  modalContent: {
    paddingTop: SPACING.xs,
  },
  fill: {
    flexGrow: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.sm,
    minHeight: 56,
  },
  title: {
    flex: 1,
    color: HOME.text,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  right: {
    flexDirection: "row",
    gap: SPACING.md,
  },
});
