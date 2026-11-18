import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import type { FailureEntry } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { historySummary, type LandingEntry } from "@/components/flightgame/landing/history";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { ReportCard } from "@/components/flightgame/landing/LandingOverlay";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The score's colour, as the report card's verdicts.
const scoreTint = (e: LandingEntry | FailureEntry) =>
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
// Challenge ends with. Under them the memory-item debriefs (Home's drills
// and the surprise failures), kept apart so the landings' best and average
// stay the landings'.
export default function StatisticsScreen() {
  const router = useRouter();
  const history = landingHistoryStore.use() ?? [];
  const failures = failureHistoryStore.use() ?? [];
  const [open, setOpen] = useState<LandingEntry | null>(null);
  const [openFailure, setOpenFailure] = useState<FailureEntry | null>(null);
  const { count, best } = historySummary(history);
  const done = (
    <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  );
  const newest = [...history].reverse();
  const newestFailures = [...failures].reverse();
  const average = count ? Math.round(history.reduce((a, e) => a + e.report.score, 0) / count) : null;
  return (
    <View style={styles.fill}>
      <Sheet title="Statistics" modal right={done}>
        {count === 0 && failures.length === 0 ? (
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
            {count > 0 && (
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
            )}
            {count > 0 && <SectionLabel>Landings</SectionLabel>}
            {count > 0 && (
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
            )}
            {failures.length > 0 && (
              <>
                <SectionLabel>Memory items</SectionLabel>
                <Card>
                  {newestFailures.map((e, i) => (
                    <Row
                      key={e.id}
                      first={i === 0}
                      icon="warning"
                      tint={scoreTint(e)}
                      title={e.title}
                      detail={[when(e.at), e.mode === "drill" ? "Drill" : `Surprise, ${e.detail}`]
                        .filter(Boolean)
                        .join(" · ")}
                      value={`${e.report.score} · ${e.report.grade}`}
                      onPress={() => setOpenFailure(e)}
                    />
                  ))}
                </Card>
              </>
            )}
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
      {openFailure && (
        <ReportCard
          report={openFailure.report}
          kicker={`${openFailure.report.title} · memory items`}
          subtitle={when(openFailure.at)}
          actions={[{ label: "Close", onPress: () => setOpenFailure(null), primary: true }]}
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
