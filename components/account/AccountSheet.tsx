// Android and the web: accounts are on iPhone and iPad only (decided 18 Nov
// 2026, the user), so this page only says so (AccountSheet.ios.tsx signs in).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { PillButton } from "@/components/ui/Ink";

import type { AccountSheetProps } from "./AccountSheet.types";

export default function AccountSheet({ onDone, skipLabel }: AccountSheetProps) {
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <Text style={styles.lead}>Accounts are on iPhone and iPad for now. Everything you do here stays on this device.</Text>
      <PillButton dark title={skipLabel} onPress={() => onDone(null)} />
    </View>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  root: { gap: SPACING.xl },
  lead: { color: HOME.text2, fontSize: 17, lineHeight: 23 },
}));
