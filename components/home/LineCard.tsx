// A plain card of Home's with one thing to do: its words on the left, its
// button on the right (the Daily Challenge's and the engine failure's).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { PillButton } from "@/components/ui/Ink";

export default function LineCard({
  kicker,
  title,
  line,
  label,
  action,
  actionLabel,
  onPress,
}: {
  kicker?: string; // in the Challenge's sunlit words
  title: string;
  line: string;
  label: string; // the words, for VoiceOver
  action: string;
  actionLabel: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <View style={styles.words} accessible accessibilityLabel={label}>
        {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.line} numberOfLines={kicker ? 1 : 2}>
          {line}
        </Text>
      </View>
      <PillButton small dark text="callout" title={action} accessibilityLabel={actionLabel} onPress={onPress} style={styles.button} />
    </View>
  );
}

const useStyles = lookStyles(({ HOME_SHEET, INK }) => StyleSheet.create({
  card: {
    flexGrow: 1, // on an iPad two share the height of the card beside them
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    padding: SPACING.lg + 4,
    backgroundColor: HOME_SHEET.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME_SHEET.cardEdge,
  },
  words: {
    flex: 1,
    gap: 4,
  },
  kicker: {
    color: INK.sunlit,
    fontSize: 15,
    fontWeight: "500",
  },
  title: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "700",
    lineHeight: 22,
  },
  line: {
    color: INK.text2,
    fontSize: 15,
  },
  button: {
    height: 44,
    paddingHorizontal: SPACING.xl,
  },
}));
