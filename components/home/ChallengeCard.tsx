// Home's first card (decided 28 Nov 2026, the user: the Challenge is the
// game that brings pilots in, so it comes first and is the easiest thing
// to tap): what the Challenge is, the pilot's best touchdown and their
// place on the ranking (or the softest to beat), the Challenge flown in
// one tap and the Ranking beside it. The figures come from
// ranking.ts, challengeFigures.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { HOME_CARD, SPACING } from "@/components/flightgame/theme";
import type { Figure } from "@/components/ranking/ranking";
import { CardButton, gradientOf } from "@/components/tester/Cards";

const LOOK = HOME_CARD.challenge;

export default function ChallengeCard({
  figures,
  onFly,
  onRanking,
}: {
  figures: [Figure, Figure];
  onFly: () => void;
  onRanking: () => void;
}) {
  return (
    <View style={[styles.card, gradientOf(LOOK)]}>
      <Text style={styles.kicker}>THE CHALLENGE</Text>
      <Text style={styles.title}>Land softer than everyone</Text>
      <Text style={styles.detail}>From 400 ft on Velana&apos;s runway 36, calm and clear. The softest touchdown tops the ranking.</Text>
      <View style={styles.figures}>
        {figures.map((f) => (
          <View key={f.label} style={styles.figure} accessible accessibilityLabel={`${f.label}: ${f.value === "–" ? "none yet" : f.value}`}>
            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
              {f.value}
            </Text>
            <Text style={styles.label} numberOfLines={1}>
              {f.label}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.buttons}>
        <CardButton filled icon="flight-land" label="Fly the Challenge" onPress={onFly} />
        <CardButton icon="leaderboard" label="Ranking" onPress={onRanking} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    borderCurve: "continuous",
    overflow: "hidden",
    padding: SPACING.lg + 4,
    gap: 4,
  },
  kicker: {
    color: LOOK.text,
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: 1.2,
  },
  title: {
    color: LOOK.text,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 2,
  },
  detail: {
    color: LOOK.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  figures: {
    flexDirection: "row",
    gap: SPACING.sm + 2,
    marginTop: SPACING.md,
  },
  figure: {
    flex: 1,
    gap: 2,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: 16,
    borderCurve: "continuous",
    backgroundColor: HOME_CARD.figure,
  },
  value: {
    color: LOOK.text,
    fontSize: 26,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  label: {
    color: LOOK.text2,
    fontSize: 13,
    fontWeight: "500",
  },
  buttons: {
    gap: SPACING.sm + 2,
    marginTop: SPACING.lg,
  },
});
