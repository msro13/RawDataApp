// Home's greeting's second line (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): the pilot's rank, its bar to the next and
// the run of days flown, one line as tall as the seat's line it replaced
// so the sheet low still shows the Challenge; a tap opens Profile, where
// the rank and the badges are in full. The bar's filled part in the app's
// blue (theme.ts's rule over INK).
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import type { RankState } from "@/components/progress/xp";

export default function ProgressLine({ rank, run, onPress }: { rank: RankState; run: string; onPress: () => void }) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`${rank.rank.title}${rank.next ? `, ${rank.toNext} XP to ${rank.next.title}` : ""}. Run: ${run}. Opens Profile.`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.rank} numberOfLines={1}>
        {rank.rank.title}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(rank.progress * 100)}%` }]} />
      </View>
      <MaterialIcons name="local-fire-department" size={16} color={HOME.text2} />
      <Text style={styles.run} numberOfLines={1}>
        {run}
      </Text>
    </Pressable>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    minHeight: 20,
  },
  pressed: {
    opacity: 0.6,
  },
  rank: {
    flexShrink: 1,
    color: HOME.text,
    fontSize: 15,
    fontWeight: "600",
  },
  track: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: HOME.fieldEdge,
    overflow: "hidden",
    marginRight: SPACING.xs,
  },
  fill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: HOME.sky,
  },
  run: {
    flexShrink: 1,
    color: HOME.text2,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
}));
