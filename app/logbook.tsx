import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import FlightRow from "@/components/flightgame/logbook/LogRow";
import { logSummary, MAX_APPROACHES, whenFlown, type LogSummary } from "@/components/flightgame/debrief/log";
import { clearApproachLog, useApproachLog } from "@/components/flightgame/debrief/logStore";
import type { FailureEntry } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { ReportCard } from "@/components/flightgame/landing/LandingOverlay";
import DebriefDeck from "@/components/flashcards/DebriefDeck";
import { isLogFilter, LOG_FILTERS, logBest, logRows, type LogFilter, type LogSources } from "@/components/flightgame/logbook/logbook";
import { SPACING } from "@/components/flightgame/theme";
import { ACTIVITIES } from "@/components/ui/activities";
import { lookStyles } from "@/components/ui/scheme";
import { confirmAction } from "@/components/tasksharing/confirm";
import { Card, Figures, Footnote, Row, SectionLabel, TintCard } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { Segmented } from "@/components/tester/Choice";
import { PillButton } from "@/components/ui/Buttons";

const PAGE = 20; // approaches shown, then "Show more"

// The Approach tab (13 Nov 2026; the approaches flown, 18 Nov 2026, the
// design critique's finding 7, one job per tab: Home's card flies the next
// approach, this tab keeps the ones flown). Since 1 Dec 2026 the logbook
// (the user: one logbook; Statistics, a sheet of its own until then, is
// here): the approaches, each with its debrief (components/flightgame/
// debrief), opened to read again and fly again; the Challenge's landings and
// the memory items' debriefs, each opening on its report card; one best for
// each (components/flightgame/logbook). New approach sets another up.
// A tab until 14 Dec 2026, then a modal sheet from Profile's "Your flights"
// (the user: the Logbook was not intuitive as a tab; `filter` opens it on
// one of its three lists).
export default function LogbookScreen() {
  const styles = useStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();
  const log = useApproachLog();
  const landings = landingHistoryStore.use() ?? [];
  const failures = failureHistoryStore.use() ?? [];
  const [filter, setFilter] = useState<LogFilter>(isLogFilter(params.filter) ? params.filter : "approaches");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<LandingEntry | FailureEntry | null>(null);
  const src: LogSources = { approaches: log, landings, failures };
  const recent = logRows(src, "approaches");
  const setup = () => router.push("/setup");
  const pick = (f: LogFilter) => {
    setFilter(f);
    setShown(PAGE);
  };

  return (
    <View style={styles.fill}>
      <Sheet title="Logbook" modal onClose={() => router.back()}>
        <Segmented value={filter} options={LOG_FILTERS.map((f) => f.id)} label="Logbook" labelOf={(id) => LOG_FILTERS.find((f) => f.id === id)!.label} onChange={pick} />
        {filter !== "approaches" ? (
          <OtherLog filter={filter} src={src} shown={shown} onMore={() => setShown((n) => n + PAGE)} onOpen={setOpen} />
        ) : log.length === 0 ? (
          <>
            <TintCard icon={ACTIVITIES.approach.icon} hue={ACTIVITIES.approach.hue} title="Set up an approach" detail="The approach, the wind, the weather and the time of day" onPress={setup} />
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
            <SectionLabel right={<PillButton dark small text="subheadline" title="New approach" onPress={setup} style={styles.fresh} />}>Flown</SectionLabel>
            <Card>
              {recent.slice(0, shown).map((r, i) => (
                <FlightRow key={r.e.id} row={r} first={i === 0} onPress={() => router.push({ pathname: "/debrief", params: { id: r.e.id } })} />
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
          <Footnote>Kept on this device: the latest {MAX_APPROACHES} approaches.</Footnote>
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
          icon={filter === "challenge" ? ACTIVITIES.challenge.icon : ACTIVITIES.memory.icon}
          hue={filter === "challenge" ? ACTIVITIES.challenge.hue : ACTIVITIES.memory.hue}
          title={filter === "challenge" ? "No Challenge flown yet" : "No memory items flown yet"}
          detail={
            filter === "challenge"
              ? "Fly the Challenge from Home: each landing is scored and kept here."
              : "Fly a drill from A320 memory items, or a surprise failure from Setup."
          }
        />
      </Card>
    );
  }
  return (
    <>
      {best && (
        <Card>
          <Figures
            items={[
              { value: String(rows.length), label: filter === "challenge" ? (rows.length === 1 ? "landing" : "landings") : rows.length === 1 ? "debrief" : "debriefs" },
              best,
            ]}
          />
        </Card>
      )}
      <SectionLabel>{filter === "challenge" ? "Landings" : "Debriefs"}</SectionLabel>
      <Card>
        {rows.slice(0, shown).map((r, i) => (
          <FlightRow key={r.e.id} row={r} first={i === 0} onPress={() => onOpen(r.e as LandingEntry | FailureEntry)} />
        ))}
        {rows.length > shown && (
          <Row icon="expand-more" title={`Show ${Math.min(PAGE, rows.length - shown)} more`} onPress={onMore} />
        )}
      </Card>
    </>
  );
}

// The log in three figures, then how the approaches ended.
function Stats({ summary: s }: { summary: LogSummary }) {
  const styles = useStyles();
  const pct = s.checked > 0 ? `${Math.round((100 * s.stable) / s.checked)}%` : "–";
  const ended = [
    `${s.landed} landed`,
    `${s.goArounds} go-around${s.goArounds === 1 ? "" : "s"}`,
    ...(s.crashes > 0 ? [`${s.crashes} crash${s.crashes === 1 ? "" : "es"}`] : []),
  ].join(" · ");
  return (
    <Card>
      <Figures
        items={[
          { value: String(s.flown), label: s.flown === 1 ? "approach" : "approaches" },
          { value: pct, label: "stable at the gate" },
          { value: s.bestLanding ? String(s.bestLanding.score) : "–", label: s.bestLanding ? `best landing, ${s.bestLanding.grade}` : "best landing" },
        ]}
      />
      <Text style={styles.ended}>{ended}</Text>
    </Card>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  fresh: {
    height: 34,
    borderRadius: 17,
  },
  ended: {
    color: HOME.text2,
    fontSize: 15,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
}));
