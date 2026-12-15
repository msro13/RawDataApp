// The web: accounts are in the app only (on iPhone and iPad since 18 Nov
// 2026, on Android too since 15 Dec 2026, the user), so this page only says
// so (AccountSheet.native.tsx signs in).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { HOME, SPACING } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";

import type { AccountSheetProps } from "./AccountSheet.types";

export default function AccountSheet({ onDone, skipLabel }: AccountSheetProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.lead}>Accounts are in the Runway 35 app. Everything you do here stays on this device.</Text>
      <PillButton dark title={skipLabel} onPress={() => onDone(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  lead: { color: HOME.text2, fontSize: 17, lineHeight: 23 },
});
