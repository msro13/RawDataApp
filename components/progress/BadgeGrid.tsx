// The badges as patches on their page (app/badges.tsx; on Profile until 29
// Dec 2026): each group's in their order, the earned ones in the group's
// colour, the rest grey with what earns them; a dot on those new since they
// were last shown (seenStore.ts).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING, type Hue } from "@/components/flightgame/theme";
import Glyph from "@/components/ui/Glyph";
import { gradient } from "@/components/ui/gradient";
import { lookStyles, useLook } from "@/components/ui/scheme";
import type { Badge, BadgeId } from "@/data/badges";

import { badgeList } from "./badges";

export const BADGE_HUE: Record<Badge["group"], Hue> = { landing: "orange", training: "blue", habit: "green" };

// A badge's round patch, lit once earned.
export function Patch({ badge, on, size }: { badge: Badge; on: boolean; size: number }) {
  const { HOME, HUE } = useLook();
  const styles = useStyles();
  return (
    <View style={[styles.patch, { width: size, height: size, borderRadius: size / 2 }, on ? gradient(HUE[BADGE_HUE[badge.group]].tile) : styles.locked]}>
      <Glyph name={badge.icon} size={size * 0.5} color={on ? "#FFFFFF" : HOME.text3} />
    </View>
  );
}

export default function BadgeGrid({ group, earned, fresh }: { group: Badge["group"]; earned: ReadonlySet<BadgeId>; fresh: readonly BadgeId[] }) {
  const styles = useStyles();
  return (
    <View style={styles.grid}>
      {badgeList(earned)
        .filter(({ badge }) => badge.group === group)
        .map(({ badge, earned: on }) => (
          <View key={badge.id} style={styles.card} accessible accessibilityLabel={`${badge.title}. ${on ? "Earned. " : ""}${badge.how}`}>
            <Patch badge={badge} on={on} size={56} />
            <View style={styles.words}>
              <Text style={styles.title}>{badge.title}</Text>
              <Text style={styles.how}>{badge.how}</Text>
            </View>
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
    gap: SPACING.md,
  },
  card: {
    flexGrow: 1,
    flexBasis: 150,
    alignItems: "center",
    gap: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.lg,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  patch: {
    alignItems: "center",
    justifyContent: "center",
  },
  locked: {
    backgroundColor: HOME.field,
  },
  words: {
    alignItems: "center",
    gap: 2,
  },
  title: {
    color: HOME.text,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  how: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 17,
    textAlign: "center",
  },
  dot: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: HOME.sky,
  },
}));
