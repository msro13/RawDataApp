// Home's first card (decided 28 Nov 2026, the user: the Challenge is the
// game that brings pilots in, so it comes first and is the easiest thing
// to tap): what the Challenge is, the pilot's best touchdown and their
// place on the ranking (or the softest to beat), the Challenge flown in
// one tap and the Ranking beside it. The figures come from
// ranking.ts, challengeFigures. `fill`: as tall as the approach card beside
// it on an iPad (columns.ts), its buttons at its foot.
// Black and white since 11 Dec 2026 (INK), in the light of the sunset behind
// the sheet (LIGHT): Fly Now! the page's one white
// pill. Its name, Perfect Touchdowns, on The Challenge's line where the card is
// wide enough (an iPad's), else under it; and only "Short final, fully
// configured, wind calm, cleared to land" under them (9 Dec 2026, the user,
// on a screenshot of Home; the words of 14 Dec 2026, Buttery Touchdowns and
// "Wind calm. No excuses." before).
// Since 13 Dec 2026 (the plan's "Fun and progression" row): a new pilot's
// empty best gives way to one line, and under the buttons the Daily
// Challenge's Today row, its conditions, where the pilot stands today, the
// time to the next, and its own Fly.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { INK, LIGHT, SPACING } from "@/components/flightgame/theme";
import type { Figure } from "@/components/ranking/ranking";
import { gradient } from "@/components/ui/gradient";
import { PillButton } from "@/components/ui/Ink";

import { FIRST_LANDING } from "./today";

export type TodayRow = {
  conditions: string;
  status: string;
  reset: string;
  onFly: () => void;
};

export default function ChallengeCard({
  figures,
  onFly,
  onRanking,
  fill = false,
  today,
}: {
  figures: [Figure, Figure];
  onFly: () => void;
  onRanking: () => void;
  fill?: boolean;
  today?: TodayRow;
}) {
  // A new pilot: one line in place of an empty best, the softest to beat
  // still beside it when the ranking has one.
  const fresh = figures[0].kind === "none";
  const shown = fresh ? figures.filter((f) => f.kind !== "none") : figures;
  return (
    <View style={[styles.card, gradient(LIGHT.sunset), fill && styles.fill]}>
      <View style={styles.heading}>
        <Text style={styles.kicker}>The Challenge</Text>
        <Text style={styles.title}>Perfect Touchdowns</Text>
      </View>
      <Text style={styles.detail}>Short final, fully configured, wind calm, cleared to land</Text>
      {fresh ? <Text style={styles.first}>{FIRST_LANDING}</Text> : null}
      {shown.length > 0 ? (
        <View style={styles.figures}>
          {shown.map((f) => (
            <View
              key={f.label}
              style={styles.figure}
              accessible
              accessibilityLabel={`${f.label}: ${f.value === "–" ? "none yet" : f.value}`}
            >
              <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                {f.value}
              </Text>
              <Text style={styles.label} numberOfLines={1}>
                {f.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={[styles.buttons, fill && styles.foot]}>
        <PillButton title="Fly Now!" onPress={onFly} />
        <PillButton dark title="Ranking" onPress={onRanking} />
      </View>
      {today ? (
        <Pressable
          onPress={today.onFly}
          accessibilityRole="button"
          accessibilityLabel={`Daily Challenge: ${today.conditions}. ${today.status}. Next in ${today.reset}.`}
          style={({ pressed }) => [
            styles.today,
            pressed && styles.todayPressed,
          ]}
        >
          <View style={styles.todayWords}>
            <Text style={styles.todayKicker}>
              Daily Challenge · next in {today.reset}
            </Text>
            <Text style={styles.todayLine} numberOfLines={1}>
              {today.conditions}
            </Text>
            <Text style={styles.todayStatus} numberOfLines={1}>
              {today.status}
            </Text>
          </View>
          <View style={styles.todayFly}>
            <MaterialIcons
              name="flight-takeoff"
              size={22}
              color={INK.onButton}
            />
          </View>
        </Pressable>
      ) : null}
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
  first: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 23,
    marginTop: SPACING.md,
  },
  today: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginTop: SPACING.md,
    padding: SPACING.md + 2,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: INK.litInset,
  },
  todayPressed: {
    opacity: 0.7,
  },
  todayWords: {
    flex: 1,
    gap: 2,
  },
  todayKicker: {
    color: INK.sunlit,
    fontSize: 13,
    fontWeight: "600",
  },
  todayLine: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "700",
  },
  todayStatus: {
    color: INK.text2,
    fontSize: 14,
  },
  todayFly: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.button,
  },
  fill: {
    flex: 1,
  },
  foot: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
});
