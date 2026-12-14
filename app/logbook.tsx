import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { MaterialIcons } from "@expo/vector-icons";

import { TONE_COLOUR } from "@/components/flightgame/debrief/DebriefCard";
import {
  debriefOfEntry,
  logSummary,
  MAX_APPROACHES,
  setupLine,
  whenFlown,
  type LogSummary,
  type LoggedApproach,
} from "@/components/flightgame/debrief/log";
import { clearApproachLog, useApproachLog } from "@/components/flightgame/debrief/logStore";
import type { FailureEntry } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { ReportCard } from "@/components/flightgame/landing/LandingOverlay";
import DebriefDeck from "@/components/flashcards/DebriefDeck";
import { isLogFilter, LOG_FILTERS, logBest, logCounts, logRows, type LogFilter, type LogSources } from "@/components/flightgame/logbook/logbook";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { confirmAction } from "@/components/tasksharing/confirm";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import CircleButton from "@/components/tester/CircleButton";
import Sheet from "@/components/tester/Sheet";
import type { Outcome, Tone } from "@/sim/game/approach";

const OUTCOME_ICON: Record<Outcome, keyof typeof MaterialIcons.glyphMap> = {
  landed: "flight-land",
  "go-around": "flight-takeoff",
  crash: "report",
};
const ROW_TINT: Record<Tone, string> = { ...TONE_COLOUR, info: HOME.text };
const PAGE = 20; // approaches shown, then "Show more"

// The score's colour, as the report card's verdicts.
const scoreTint = (e: LandingEntry | FailureEntry) =>
  e.report.crashed || e.report.score < 40 ? HOME.red : e.report.score >= 75 ? HOME.green : HOME.orange;

// The Approach tab (13 Nov 2026; the approaches flown, 18 Nov 2026, the
// design critique's finding 7, one job per tab: Home's card flies the next
// approach, this tab keeps the ones flown). Since 1 Dec 2026 the logbook
// (the user: one logbook; Statistics, a sheet of its own until then, is
// here): the approaches, each with its debrief (components/flightgame/
// debrief), opened to read again and fly again; the Challenge's landings and
// the memory items' debriefs, each opening on its report card; one best for
// each (components/flightgame/logbook). "+" sets up a new approach.
// A tab until 14 Dec 2026, then a modal sheet from Profile's "Your flights"
// (the user: the Logbook was not intuitive as a tab; `filter` opens it on
// one of its three lists).
export default function LogbookScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();
  const log = useApproachLog();
  const landings = landingHistoryStore.use() ?? [];
  const failures = failureHistoryStore.use() ?? [];
  const [filter, setFilter] = useState<LogFilter>(isLogFilter(params.filter) ? params.filter : "approaches");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<LandingEntry | FailureEntry | null>(null);
  const src: LogSources = { approaches: log, landings, failures };
  const counts = logCounts(src);
  const recent = [...log].reverse();
  const setup = () => router.push("/setup");
  const pick = (f: LogFilter) => {
    setFilter(f);
    setShown(PAGE);
  };

  return (
    <View style={styles.fill}>
      <Sheet title="Logbook" modal onClose={() => router.back()} right={<CircleButton icon="plus" label="New approach" onPress={setup} />}>
        <View style={styles.chips} accessibilityRole="tablist">
          {LOG_FILTERS.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => pick(f.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === f.id }}
              style={[styles.chip, filter === f.id && styles.chipOn]}
            >
              <Text style={[styles.chipText, filter === f.id && styles.chipTextOn]}>
                {f.label}
                {counts[f.id] > 0 ? ` ${counts[f.id]}` : ""}
              </Text>
            </Pressable>
          ))}
        </View>
        {filter !== "approaches" ? (
          <OtherLog filter={filter} src={src} shown={shown} onMore={() => setShown((n) => n + PAGE)} onOpen={setOpen} />
        ) : log.length === 0 ? (
          <>
            <ActionCard icon="tune" title="Set up an approach" detail="Distance and intercept, wind, turbulence and ceiling, in three steps" onPress={setup} />
            <Card>
              <Row
                first
                icon="fact-check"
                title="A debrief after each approach"
                detail="Stable by the gate or not, the PM's callouts on final, the touchdown or the go-around: kept here to read again and fly again."
              />
            </Card>
          </>
        ) : (
          <>
            <Stats summary={logSummary(log)} />
            <SectionLabel>Flown</SectionLabel>
            <Card>
              {recent.slice(0, shown).map((e, i) => (
                <FlownRow key={e.id} entry={e} first={i === 0} onPress={() => router.push({ pathname: "/debrief", params: { id: e.id } })} />
              ))}
              {recent.length > shown && (
                <Row icon="expand-more" title={`Show ${Math.min(PAGE, recent.length - shown)} more`} onPress={() => setShown((n) => n + PAGE)} />
              )}
            </Card>
          </>
        )}

        {filter === "approaches" && log.length > 0 && (
          <Card>
            <Row
              first
              icon="delete"
              destructive
              title="Clear the log"
              onPress={() =>
                confirmAction("Clear the log?", "Every approach flown and its debrief is removed from this device.", "Clear", () => {
                  clearApproachLog();
                  setShown(PAGE);
                })
              }
            />
          </Card>
        )}
        {filter === "approaches" && log.length > 0 && (
          <View style={styles.foot}>
            <Text style={styles.footText}>Kept on this device: the latest {MAX_APPROACHES} approaches.</Text>
          </View>
        )}
      </Sheet>
      {open &&
        ("mode" in open ? (
          // A memory-item drill's debrief: its flashcards, as after the flight.
          <DebriefDeck
            report={(open as FailureEntry).report}
            subtitle={whenFlown(open.at)}
            modal
            onClose={() => setOpen(null)}
            actions={[{ label: "Close", onPress: () => setOpen(null), primary: true }]}
          />
        ) : (
          <ReportCard
            report={open.report}
            subtitle={[(open as LandingEntry).title, whenFlown(open.at)].filter(Boolean).join(" · ")}
            actions={[{ label: "Close", onPress: () => setOpen(null), primary: true }]}
          />
        ))}
    </View>
  );
}

// The Challenge's landings or the memory items: their best, then each,
// newest first, opening on its report card.
function OtherLog({
  filter,
  src,
  shown,
  onMore,
  onOpen,
}: {
  filter: Exclude<LogFilter, "approaches">;
  src: LogSources;
  shown: number;
  onMore: () => void;
  onOpen: (e: LandingEntry | FailureEntry) => void;
}) {
  const rows = logRows(src, filter);
  const best = logBest(src, filter);
  if (rows.length === 0) {
    return (
      <Card>
        <Row
          first
          icon={filter === "challenge" ? "emoji-events" : "warning"}
          title={filter === "challenge" ? "No Challenge flown yet" : "No memory items flown yet"}
          detail={
            filter === "challenge"
              ? "Fly the Challenge from Home: each landing is scored and kept here."
              : "Fly a drill from Home's Memory items, or a surprise failure from Setup."
          }
        />
      </Card>
    );
  }
  return (
    <>
      {best && (
        <Card style={styles.stats}>
          <View style={styles.figures}>
            <Figure value={String(rows.length)} label={filter === "challenge" ? (rows.length === 1 ? "landing" : "landings") : rows.length === 1 ? "debrief" : "debriefs"} />
            <Figure value={best.value} label={best.label} />
          </View>
        </Card>
      )}
      <SectionLabel>{filter === "challenge" ? "Landings" : "Debriefs"}</SectionLabel>
      <Card>
        {rows.slice(0, shown).map((r, i) => {
          const e = r.e as LandingEntry | FailureEntry;
          const memory = r.kind === "memory";
          const detail = memory
            ? [whenFlown(e.at), (e as FailureEntry).mode === "drill" ? "Drill" : `Surprise, ${(e as FailureEntry).detail}`]
            : [whenFlown(e.at), (e as LandingEntry).rankingG ? `${(e as LandingEntry).rankingG!.toFixed(2)} g` : ""];
          return (
            <Row
              key={e.id}
              first={i === 0}
              icon={memory ? "warning" : "emoji-events"}
              tint={scoreTint(e)}
              title={memory ? (e as FailureEntry).report.title : (e as LandingEntry).title || "Challenge"}
              detail={detail.filter(Boolean).join(" · ")}
              value={`${e.report.score} · ${e.report.grade}`}
              onPress={() => onOpen(e)}
            />
          );
        })}
        {rows.length > shown && (
          <Row icon="expand-more" title={`Show ${Math.min(PAGE, rows.length - shown)} more`} onPress={onMore} />
        )}
      </Card>
    </>
  );
}

// An approach flown: how it went, where from and when; its landing's score.
function FlownRow({ entry, first, onPress }: { entry: LoggedApproach; first: boolean; onPress: () => void }) {
  const d = debriefOfEntry(entry);
  return (
    <Row
      first={first}
      icon={OUTCOME_ICON[entry.facts.outcome]}
      tint={ROW_TINT[d.tone]}
      title={d.headline}
      detail={`${setupLine(entry.setup)}\n${whenFlown(entry.at)}`}
      value={entry.facts.outcome === "landed" && d.landing ? String(d.landing.score) : undefined}
      onPress={onPress}
    />
  );
}

// The log in three figures, then how the approaches ended.
function Stats({ summary: s }: { summary: LogSummary }) {
  const pct = s.checked > 0 ? `${Math.round((100 * s.stable) / s.checked)}%` : "–";
  const ended = [
    `${s.landed} landed`,
    `${s.goArounds} go-around${s.goArounds === 1 ? "" : "s"}`,
    ...(s.crashes > 0 ? [`${s.crashes} crash${s.crashes === 1 ? "" : "es"}`] : []),
  ].join(" · ");
  return (
    <Card style={styles.stats}>
      <View style={styles.figures}>
        <Figure value={String(s.flown)} label={s.flown === 1 ? "approach" : "approaches"} />
        <Figure value={pct} label="stable at the gate" />
        <Figure value={s.bestLanding ? String(s.bestLanding.score) : "–"} label={s.bestLanding ? `best landing, ${s.bestLanding.grade}` : "best landing"} />
      </View>
      <Text style={styles.ended}>{ended}</Text>
    </Card>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={styles.figureValue}>{value}</Text>
      <Text style={styles.figureLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACING.lg,
    borderRadius: 20,
    justifyContent: "center",
    backgroundColor: HOME.field,
  },
  chipOn: {
    backgroundColor: HOME.accent,
  },
  chipText: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "500",
  },
  chipTextOn: {
    color: HOME.onAccent,
    fontWeight: "600",
  },
  stats: {
    padding: 20,
    gap: SPACING.md,
  },
  figures: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  figure: {
    flex: 1,
    gap: 2,
  },
  figureValue: {
    color: HOME.text,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  figureLabel: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  ended: {
    color: HOME.text2,
    fontSize: 15,
  },
  foot: {
    paddingHorizontal: SPACING.xs,
  },
  footText: {
    color: HOME.text3,
    fontSize: 13,
  },
});
