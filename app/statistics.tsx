import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { historySummary, type LandingEntry } from "@/components/flightgame/landing/history";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { ReportCard } from "@/components/flightgame/landing/LandingOverlay";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The score's colour, as the report card's verdicts.
const scoreTint = (e: LandingEntry) =>
  e.report.crashed || e.report.score < 40 ? HOME.red : e.report.score >= 75 ? HOME.green : HOME.orange;

const when = (at: string) => {
  const d = new Date(at);
  return Number.isNaN(d.getTime())
    ? ""
    : `${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${d.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
};

// Statistics, a modal sheet from Home's tile (decided 18 Nov 2026, the
// user): every landing the game has scored, the approaches' and the
// Challenge's, the newest first; one tapped opens on the report card the
// Challenge ends with.
export default function StatisticsScreen() {
  const router = useRouter();
  const history = landingHistoryStore.use() ?? [];
  const [open, setOpen] = useState<LandingEntry | null>(null);
  const { count, best } = historySummary(history);
  const done = (
    <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  );
  const newest = [...history].reverse();
  const average = count ? Math.round(history.reduce((a, e) => a + e.report.score, 0) / count) : null;
  return (
    <View style={styles.fill}>
      <Sheet title="Statistics" modal right={done}>
        {count === 0 ? (
          <Card>
            <Row
              first
              icon="flight-land"
              title="No landings yet"
              detail="Fly an approach or the Challenge: each landing is scored and kept here."
            />
          </Card>
        ) : (
          <>
            <View style={styles.summary}>
              {[
                { value: String(count), label: count === 1 ? "Landing" : "Landings" },
                { value: String(best), label: "Best" },
                { value: String(average), label: "Average" },
              ].map((x) => (
                <View key={x.label} style={styles.stat}>
                  <Text style={styles.statValue}>{x.value}</Text>
                  <Text style={styles.statLabel}>{x.label}</Text>
                </View>
              ))}
            </View>
            <SectionLabel>Landings</SectionLabel>
            <Card>
              {newest.map((e, i) => (
                <Row
                  key={e.id}
                  first={i === 0}
                  icon={e.kind === "challenge" ? "emoji-events" : "flight-land"}
                  tint={scoreTint(e)}
                  title={e.title}
                  detail={[when(e.at), e.detail].filter(Boolean).join(" · ")}
                  value={`${e.report.score} · ${e.report.grade}`}
                  onPress={() => setOpen(e)}
                />
              ))}
            </Card>
          </>
        )}
      </Sheet>
      {open && (
        <ReportCard
          report={open.report}
          subtitle={[open.title, when(open.at)].filter(Boolean).join(" · ")}
          actions={[{ label: "Close", onPress: () => setOpen(null), primary: true }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  done: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  doneText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
  },
  summary: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.md,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  statValue: {
    color: HOME.text,
    fontSize: 26,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    color: HOME.text2,
    fontSize: 13,
    marginTop: 2,
  },
});
