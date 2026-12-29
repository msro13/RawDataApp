// The Challenge's board in short, on Home: the pilot's best with their
// place, beside the ranking's first three (26 Dec 2026, the user; on the
// Challenge's card until 29 Dec). A press opens the whole board. The best
// and the place come from ranking.ts, challengeFigures; the first three from
// the standing kept on the device.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { formatG, reviewMark, type Figure, type RankingEntry } from "@/components/ranking/ranking";
import { Giving } from "@/components/tester/Cards";
import { lookStyles } from "@/components/ui/scheme";

const useMedal = lookStyles(({ HOME }) => [HOME.gold, HOME.silver, HOME.bronze]);

export default function RankingCard({ figures: [best, place], leaders, onPress }: {
  figures: [Figure, Figure];
  leaders: readonly RankingEntry[]; // the ranking's first three, the softest first
  onPress: () => void;
}) {
  const styles = useStyles();
  const medal = useMedal();
  const mine = best.kind === "none" ? "No Challenge flown yet" : `Your best ${best.value}${place.kind === "place" ? `, ${place.value} ${place.label}` : ""}`;
  const top = leaders.map((e) => `${e.position}, ${e.name}, ${formatG(e.g)}`).join("; ");
  return (
    <Giving label={`${mine}.${top ? ` Top ${leaders.length}: ${top}.` : ""} Opens the ranking.`} onPress={onPress} style={styles.card}>
      <View style={[styles.best, leaders.length > 0 && styles.beside]}>
        <Text style={styles.label}>{best.label}</Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{best.value}</Text>
        <Text style={styles.label} numberOfLines={2}>
          {place.kind === "place" ? `${place.value} ${place.label}` : best.kind === "none" ? "Fly the Challenge to set one" : "Not ranked yet"}
        </Text>
      </View>
      {leaders.length > 0 ? (
        <View style={styles.leaders}>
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
      ) : null}
    </Giving>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingVertical: SPACING.lg,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  best: {
    flex: 0.78,
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: SPACING.lg,
  },
  beside: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: HOME.edge,
  },
  value: {
    color: HOME.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  label: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
  },
  leaders: {
    flex: 1,
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: SPACING.lg,
  },
  leader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  position: {
    width: 14,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  name: {
    flex: 1,
    color: HOME.text,
    fontSize: 15,
  },
  g: {
    color: HOME.text2,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  me: {
    color: INK.sunlit,
    fontWeight: "600",
  },
}));
