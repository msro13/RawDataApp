// Home's Daily Challenge card (26 Dec 2026, the user: a component of its
// own; a row on the Challenge's card since 13 Dec 2026): the day's
// conditions, the same for every pilot, where the pilot stands today, the
// time to the next, and its own Fly. One line of the Challenge's sunlit words
// over a plain card: the sunset itself is the Challenge's (theme.ts's rule
// over INK).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { PillButton } from "@/components/ui/Ink";

export default function DailyCard({
  conditions,
  status,
  reset,
  onFly,
}: {
  conditions: string;
  status: string;
  reset: string; // the time to the next day's
  onFly: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <View
        style={styles.words}
        accessible
        accessibilityLabel={`Daily Challenge: ${conditions}. ${status}. Next in ${reset}.`}
      >
        <Text style={styles.kicker}>Daily Challenge · next in {reset}</Text>
        <Text style={styles.conditions}>{conditions}</Text>
        <Text style={styles.status} numberOfLines={1}>
          {status}
        </Text>
      </View>
      <PillButton small dark text="callout" title="Fly" accessibilityLabel="Fly the Daily Challenge" onPress={onFly} style={styles.fly} />
    </View>
  );
}

const useStyles = lookStyles(({ HOME_SHEET, INK }) => StyleSheet.create({
  card: {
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
  conditions: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "700",
    lineHeight: 22,
  },
  status: {
    color: INK.text2,
    fontSize: 15,
  },
  fly: {
    height: 44,
    paddingHorizontal: SPACING.xl,
  },
}));
