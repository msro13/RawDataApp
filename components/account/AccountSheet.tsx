// Android and the web: accounts are on iPhone and iPad only (decided 18 Nov
// 2026, the user), so this page only says so (AccountSheet.ios.tsx signs in).
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { HOME, SPACING } from "@/components/flightgame/theme";

import type { AccountSheetProps } from "./AccountSheet.types";

export default function AccountSheet({ onDone, skipLabel }: AccountSheetProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.lead}>Accounts are on iPhone and iPad for now. Everything you do here stays on this device.</Text>
      <Pressable onPress={() => onDone(null)} accessibilityRole="button" style={styles.button}>
        <Text style={styles.buttonText}>{skipLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.md },
  lead: { color: HOME.text2, fontSize: 16, lineHeight: 22 },
  button: { minHeight: 52, alignItems: "center", justifyContent: "center" },
  buttonText: { color: HOME.accent, fontSize: 17, fontWeight: "600" },
});
