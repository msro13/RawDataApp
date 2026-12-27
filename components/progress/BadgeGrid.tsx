// The badges as patches on Profile (13 Dec 2026, the plan's "Fun and
// progression" row): every one in its place, the earned ones white, the
// rest dim with what earns them; a dot on those new since Profile last
// showed them (seenStore.ts).
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import type { BadgeId } from "@/data/badges";

import { badgeList } from "./badges";

export default function BadgeGrid({ earned, fresh }: { earned: ReadonlySet<BadgeId>; fresh: readonly BadgeId[] }) {
  const { HOME, INK } = useLook();
  const styles = useStyles();
  return (
    <View style={styles.grid}>
      {badgeList(earned).map(({ badge, earned: on }) => (
        <View
          key={badge.id}
          style={[styles.patch, !on && styles.off]}
          accessible
          accessibilityLabel={`${badge.title}. ${on ? "Earned" : badge.how}`}
        >
          <View style={[styles.well, on && styles.wellOn]}>
            <MaterialIcons name={badge.icon} size={22} color={on ? INK.onButton : HOME.text3} />
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {badge.title}
          </Text>
          {!on ? (
            <Text style={styles.how} numberOfLines={3}>
              {badge.how}
            </Text>
          ) : null}
          {on && fresh.includes(badge.id) ? <View style={styles.dot} /> : null}
        </View>
      ))}
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  patch: {
    width: "31.5%",
    minWidth: 96,
    flexGrow: 1,
    alignItems: "center",
    gap: 6,
    padding: SPACING.md,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  off: {
    opacity: 0.7,
  },
  well: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.field,
  },
  wellOn: {
    backgroundColor: HOME.text,
  },
  title: {
    color: HOME.text,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  how: {
    color: HOME.text3,
    fontSize: 11,
    lineHeight: 14,
    textAlign: "center",
  },
  dot: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: HOME.sky,
  },
}));
