// What a landing earned, on its report (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): the points, a promotion, the badges new with
// it (progress.ts's awardsOf), coming in after the stars. White on the
// card's inset: colour stays for what it says (theme.ts's rule over INK).
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";

import type { Awards as AwardsT } from "./progress";

const DELAY_MS = 700;
const STEP_MS = 140;

function Chip({ icon, text, strong, i }: { icon: keyof typeof MaterialIcons.glyphMap; text: string; strong?: boolean; i: number }) {
  const { HOME, INK } = useLook();
  const styles = useStyles();
  return (
    <Animated.View entering={FadeInDown.delay(DELAY_MS + i * STEP_MS).duration(240)} style={[styles.chip, strong && styles.strong]}>
      <MaterialIcons name={icon} size={16} color={strong ? INK.onButton : HOME.text} />
      <Text style={[styles.text, strong && styles.strongText]} numberOfLines={1}>
        {text}
      </Text>
    </Animated.View>
  );
}

export default function Awards({ awards }: { awards: AwardsT }) {
  const styles = useStyles();
  const { xp, rankUp, badges } = awards;
  if (xp === 0 && !rankUp && badges.length === 0) return null;
  let i = 0;
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      {xp > 0 ? <Chip icon="add-circle-outline" text={`${xp} XP`} i={i++} /> : null}
      {rankUp ? <Chip icon="workspace-premium" text={`Promoted: ${rankUp.rank.title}`} strong i={i++} /> : null}
      {badges.map((b) => (
        <Chip key={b.id} icon={b.icon} text={b.title} i={i++} />
      ))}
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    backgroundColor: INK.litInset,
  },
  strong: {
    backgroundColor: HOME.text,
  },
  text: {
    color: HOME.text,
    fontSize: 14,
    fontWeight: "600",
  },
  strongText: {
    color: INK.onButton,
  },
}));
