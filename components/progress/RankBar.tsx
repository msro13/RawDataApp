// The pilot's rank with the way to the next (13 Dec 2026, the plan's "Fun
// and progression" row): its title, a bar and the points to go, on Profile
// and in Home's header (`compact`). White on black; the bar's filled part
// in the app's blue, what is here (theme.ts's rule over INK).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";

import type { RankState } from "./xp";

export default function RankBar({ rank, xp, compact }: { rank: RankState; xp: number; compact?: boolean }) {
  const styles = useStyles();
  const caption = rank.next ? `${rank.toNext.toLocaleString("en-GB")} XP to ${rank.next.title}` : `${xp.toLocaleString("en-GB")} XP`;
  return (
    <View
      style={[styles.wrap, compact && styles.compact]}
      accessible
      accessibilityLabel={`${rank.rank.title}. ${caption}`}
    >
      <View style={styles.line}>
        <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={1}>
          {rank.rank.title}
        </Text>
        {!compact ? <Text style={styles.xp}>{xp.toLocaleString("en-GB")} XP</Text> : null}
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(rank.progress * 100)}%` }]} />
      </View>
      <Text style={styles.caption} numberOfLines={1}>
        {caption}
      </Text>
    </View>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  wrap: {
    gap: 6,
    alignSelf: "stretch",
  },
  compact: {
    gap: 4,
  },
  line: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  title: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "700",
  },
  titleCompact: {
    fontSize: 15,
  },
  xp: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: HOME.fieldEdge,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: HOME.sky,
  },
  caption: {
    color: HOME.text2,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
}));
