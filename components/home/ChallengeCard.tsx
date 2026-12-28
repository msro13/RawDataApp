// Home's first card (decided 28 Nov 2026, the user: the Challenge is the
// game that brings pilots in, so it comes first and is the easiest thing
// to tap). Its layout since 26 Dec 2026 (the user, on a screenshot): the
// Challenge as a crew reads it, the user's own words (CHALLENGE_BRIEFING in
// today.ts): the approach, the checklist done, the clearance; the
// Challenge flown in one tap and the Ranking beside it; then the pilot's
// best, with their place once they have one, beside the ranking's first
// three (in the place of the softest to beat). The Daily Challenge has a card
// of its own (DailyCard.tsx). The best and the place come from ranking.ts,
// challengeFigures; the first three from the standing kept on the device.
// A new pilot has one line in place of an empty best, the first three still
// under it. `fill`: as tall as the Career's card beside it on an iPad
// (columns.ts), the figures at its foot.
// Black and white since 11 Dec 2026 (INK), in the light of the sunset
// (LIGHT): Fly Now! the page's one white pill.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { LIGHT, SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { formatG, reviewMark, type Figure, type RankingEntry } from "@/components/ranking/ranking";
import { gradient } from "@/components/ui/gradient";
import { PillButton } from "@/components/ui/Ink";

import { CHALLENGE_BRIEFING, FIRST_LANDING } from "./today";

const useMedal = lookStyles(({ HOME }) => [HOME.gold, HOME.silver, HOME.bronze]);

export default function ChallengeCard({
  figures: [best, place],
  leaders,
  onFly,
  onRanking,
  fill = false,
}: {
  figures: [Figure, Figure];
  leaders: readonly RankingEntry[]; // the ranking's first three, the softest first
  onFly: () => void;
  onRanking: () => void;
  fill?: boolean;
}) {
  const styles = useStyles();
  const fresh = best.kind === "none";
  return (
    <View style={[styles.card, gradient(LIGHT.sunset), fill && styles.fill]}>
      <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
        {CHALLENGE_BRIEFING.approach}
      </Text>
      <View style={styles.briefing}>
        <Text style={styles.line}>{CHALLENGE_BRIEFING.checklist}</Text>
        <Text style={styles.line}>{CHALLENGE_BRIEFING.clearance}</Text>
      </View>
      {fresh ? <Text style={styles.first}>{FIRST_LANDING}</Text> : null}
      <View style={[styles.buttons, fill && styles.buttonsApart]}>
        <PillButton style={{ flex: 1.25 }} title="Fly Now!" onPress={onFly} />
        <PillButton dark style={{ flex: 1 }} title="Ranking" onPress={onRanking} />
      </View>
      {!fresh || leaders.length > 0 ? (
        <View style={[styles.figures, fill && styles.foot]}>
          {fresh ? null : (
            <View
              style={[styles.best, leaders.length > 0 && styles.bestBeside]}
              accessible
              accessibilityLabel={`Your best: ${best.value}${place.kind === "place" ? `, ${place.value} ${place.label}` : ""}`}
            >
              <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                {best.value}
              </Text>
              <Text style={styles.label} numberOfLines={1}>
                {best.label}
              </Text>
              {place.kind === "place" ? (
                <Text style={styles.label} numberOfLines={1}>
                  {place.value} {place.label}
                </Text>
              ) : null}
            </View>
          )}
          {leaders.length > 0 ? <Leaders leaders={leaders} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function Leaders({ leaders }: { leaders: readonly RankingEntry[] }) {
  const styles = useStyles();
  const medal = useMedal();
  return (
    <View
      style={styles.leaders}
      accessible
      accessibilityLabel={`Top ${leaders.length}: ${leaders.map((e) => `${e.position}, ${e.name}, ${formatG(e.g)}`).join("; ")}`}
    >
      {leaders.map((e, i) => (
        <View key={e.position} style={styles.leader}>
          <Text style={[styles.position, { color: medal[i] }]}>{e.position}</Text>
          <Text style={[styles.name, e.me && styles.me]} numberOfLines={1}>
            {e.name}
            {reviewMark(e)}
          </Text>
          <Text style={[styles.g, e.me && styles.me]}>{formatG(e.g)}</Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = lookStyles(({ HOME_SHEET, INK }) => StyleSheet.create({
  card: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    padding: SPACING.lg + 4,
    backgroundColor: HOME_SHEET.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME_SHEET.cardEdge,
  },
  fill: {
    flex: 1,
  },
  title: {
    color: INK.text,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  briefing: {
    gap: 2,
    marginTop: SPACING.xs,
  },
  line: {
    color: INK.text2,
    fontSize: 17,
    lineHeight: 22,
  },
  first: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 23,
    marginTop: SPACING.md,
  },
  buttons: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  // The figures at the foot keep off them when nothing else makes the card tall.
  buttonsApart: {
    marginBottom: SPACING.md,
  },
  // The best and the first three on one inset, a hairline between them.
  figures: {
    flexDirection: "row",
    alignItems: "stretch",
    marginTop: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: INK.litInset,
  },
  foot: {
    marginTop: "auto",
  },
  best: {
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: SPACING.md + 2,
  },
  bestBeside: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: INK.edge,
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
  leaders: {
    flex: 1,
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: SPACING.md + 2,
  },
  leader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  position: {
    width: 12,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  name: {
    flex: 1,
    color: INK.text,
    fontSize: 15,
    fontWeight: "500",
  },
  g: {
    color: INK.text,
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  me: {
    color: INK.sunlit,
  },
}));
