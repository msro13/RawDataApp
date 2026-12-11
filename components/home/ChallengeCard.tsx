// Home's first card (decided 28 Nov 2026, the user: the Challenge is the
// game that brings pilots in, so it comes first and is the easiest thing
// to tap): what the Challenge is, the pilot's best touchdown and their
// place on the ranking (or the softest to beat), the Challenge flown in
// one tap and the Ranking beside it. The figures come from
// ranking.ts, challengeFigures. `fill`: as tall as the approach card beside
// it on an iPad (columns.ts), its buttons at its foot.
// Black and white since 11 Dec 2026 (INK), in the light of the sunset behind
// the sheet (LIGHT): Fly Now! the page's one white
// pill. Its name, Buttery Touchdowns, on The Challenge's line where the card is
// wide enough (an iPad's), else under it; and only "Wind calm. No
// excuses." under them (9 Dec 2026, the user, on a screenshot of Home).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { INK, LIGHT, SPACING } from "@/components/flightgame/theme";
import type { Figure } from "@/components/ranking/ranking";
import { PillButton } from "@/components/ui/Ink";
import { gradient } from "@/components/ui/gradient";

export default function ChallengeCard({
  figures,
  onFly,
  onRanking,
  fill = false,
}: {
  figures: [Figure, Figure];
  onFly: () => void;
  onRanking: () => void;
  fill?: boolean;
}) {
  return (
    <View style={[styles.card, gradient(LIGHT.sunset), fill && styles.fill]}>
      <View style={styles.heading}>
        <Text style={styles.kicker}>The Challenge</Text>
        <Text style={styles.title}>Buttery Touchdowns</Text>
      </View>
      <Text style={styles.detail}>Wind calm. No excuses.</Text>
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
      <View style={[styles.buttons, fill && styles.foot]}>
        <PillButton title="Fly Now!" onPress={onFly} />
        <PillButton dark title="Ranking" onPress={onRanking} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    padding: SPACING.lg + 4,
    gap: 4,
    backgroundColor: INK.card,
  },
  // The two words on one line where they fit, sharing a baseline.
  heading: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: SPACING.md,
  },
  kicker: {
    color: INK.sunlit,
    fontSize: 15,
    fontWeight: "500",
  },
  title: {
    color: INK.text,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  detail: {
    color: INK.text2,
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
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: INK.litInset,
  },
  value: {
    color: INK.text,
    fontSize: 26,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  label: {
    color: INK.text2,
    fontSize: 13,
    fontWeight: "500",
  },
  buttons: {
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  fill: {
    flex: 1,
  },
  foot: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
});
