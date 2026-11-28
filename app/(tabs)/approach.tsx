import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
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
const ROW_TINT: Record<Tone, string> = { ...TONE_COLOUR, info: HOME.accent };
const PAGE = 20; // approaches shown, then "Show more"

// The Approach tab (13 Nov 2026; the approaches flown, 18 Nov 2026, the
// design critique's finding 7, one job per tab: Home's card flies the next
// approach, this tab keeps the ones flown). Each approach with its
// debrief (components/flightgame/debrief), newest first, opened to read
// again and fly again; "+" sets up a new one.
export default function ApproachTab() {
  const router = useRouter();
  const log = useApproachLog();
  const [shown, setShown] = useState(PAGE);
  const recent = [...log].reverse();
  const setup = () => router.push("/setup");

  return (
    <Sheet title="Approach" right={<CircleButton icon="plus" label="New approach" onPress={setup} />}>
      {log.length === 0 ? (
        <>
          <ActionCard icon="tune" title="Set up an approach" detail="Distance and intercept, wind, turbulence and ceiling, in three steps" onPress={setup} />
          <Card>
            <Row
              first
              icon="fact-check"
              tint={HOME.green}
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
              <Row icon="expand-more" tint={HOME.neutral} title={`Show ${Math.min(PAGE, recent.length - shown)} more`} onPress={() => setShown((n) => n + PAGE)} />
            )}
          </Card>
        </>
      )}

      <SectionLabel>In the cockpit</SectionLabel>
      <Card>
        <Row first icon="swipe-left" title="Navigation display" detail="Swipe left on the PFD; swipe right to come back" />
        <Row icon="gamepad" title="Sidestick" detail="Bottom right; its sensitivity is in Profile" />
        <Row icon="tune" title="Thrust, flaps, gear, speedbrake" detail="The levers on the pedestal, as on the A320" />
      </Card>

      {log.length > 0 && (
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
      {log.length > 0 && (
        <View style={styles.foot}>
          <Text style={styles.footText}>Kept on this device: the latest {MAX_APPROACHES} approaches.</Text>
        </View>
      )}
    </Sheet>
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
  stats: {
    padding: SPACING.lg,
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
    fontSize: 28,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  figureLabel: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 17,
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
