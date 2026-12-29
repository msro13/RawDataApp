// The badges on Profile as the App Store's achievements (29 Dec 2026, the
// user's screenshot of a game's page): a few of them one over the other, the
// latest won first, and how many of them all. A press opens them
// (app/badges.tsx).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { Giving } from "@/components/tester/Cards";
import { lookStyles } from "@/components/ui/scheme";
import { BADGES, type BadgeId } from "@/data/badges";

import { Patch } from "./BadgeGrid";
import { badgeList } from "./badges";

const SHOWN = 4;
const PATCH = 60;

export default function BadgeCard({ earned, fresh, onPress }: { earned: ReadonlySet<BadgeId>; fresh: readonly BadgeId[]; onPress: () => void }) {
  const styles = useStyles();
  const all = badgeList(earned);
  const rank = (b: (typeof all)[number]) => (b.earned ? (fresh.includes(b.badge.id) ? 0 : 1) : 2);
  const shown = [...all].sort((a, b) => rank(a) - rank(b)).slice(0, SHOWN);
  const word = fresh.length ? `${fresh.length} new` : "Earned";
  return (
    <Giving label={`Badges: ${earned.size} of ${BADGES.length} earned${fresh.length ? `, ${fresh.length} new` : ""}`} onPress={onPress} style={styles.card}>
      <View style={styles.stack}>
        {shown.map(({ badge, earned: on }, i) => (
          <View key={badge.id} style={[styles.rim, { marginLeft: i === 0 ? 0 : -22, zIndex: SHOWN - i }]}>
            <Patch badge={badge} on={on} size={PATCH} />
          </View>
        ))}
      </View>
      <View style={styles.count}>
        <Text style={styles.figure}>{`${earned.size} / ${BADGES.length}`}</Text>
        <Text style={[styles.word, fresh.length > 0 && styles.new]}>{word}</Text>
      </View>
    </Giving>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  stack: {
    flexDirection: "row",
  },
  rim: {
    borderWidth: 3,
    borderColor: HOME.card,
    borderRadius: (PATCH + 6) / 2,
  },
  count: {
    alignItems: "flex-end",
    gap: 2,
  },
  figure: {
    color: HOME.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  word: {
    color: HOME.text2,
    fontSize: 15,
  },
  new: {
    color: HOME.sky,
    fontWeight: "600",
  },
}));
