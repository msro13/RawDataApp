// The engine failure's debrief, over the cockpit when the flight has ended:
// the score and the one thing to take away, the flight as flown
// (ProfileChart.tsx), what fell short with what the manual asks and its
// page, what went right, and what comes next in the aircraft. The scoring
// is sim/efato/score.ts's.
import React, { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { Dot, PillButton } from "@/components/ui/Ink";
import type { EfatoWorld } from "@/sim/efato/game";
import type { EfatoScore } from "@/sim/efato/score";
import { engineNo, KIND_LABEL } from "@/sim/efato/technique";

import type { Insets } from "./layout";
import ProfileChart from "./ProfileChart";
import { momentsOf, toneOf, type Tone } from "./trace";

const PAD = 20;
const PAGE_PAD = SPACING.md; // round the card, where the screen has no inset
const CHART_PAD = SPACING.lg;
const TONE_WORD: Record<Tone, string> = { good: "Good", fair: "In part", poor: "Missed", info: "" };

// No profile to draw for a flight that hardly left the ground.
const CHART_FROM_FT = 100;

type Props = {
  world: EfatoWorld;
  score: EfatoScore;
  insets: Insets;
  wide: boolean; // landscape: the verdict and the flight beside the list
  onAgain: () => void;
  onExit: () => void;
};

export default function Debrief({ world, score, insets, wide, onAgain, onExit }: Props) {
  const { VERDICT_TINT } = useLook();
  const styles = useStyles();
  const { plan } = world;
  const [width, setWidth] = useState(0);
  const moments = useMemo(() => momentsOf(world, score), [world, score]);
  const short = score.items.filter((i) => i.points < i.of);
  const right = score.items.filter((i) => i.points >= i.of);
  const where = plan.at.on === "RUNWAY" ? "at V1" : world.marks.fail ? `at ${Math.round(world.marks.fail.ft)} ft` : "in the climb";
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${score.heading}. ${score.total} out of 100. ${score.line}`);
  }, [score]);
  const climbed = world.trace.some((p) => p.ft > CHART_FROM_FT);

  const verdict = (
    <>
      <Text style={styles.kicker}>{`${KIND_LABEL[plan.kind]}, engine ${engineNo(plan.side)}, ${where}`}</Text>
      <View style={styles.headlineRow}>
        <Dot color={VERDICT_TINT[score.grade]} size={14} />
        <Text style={styles.headline} accessibilityRole="header">
          {score.heading}
        </Text>
        <Text style={styles.total} accessibilityLabel={`${score.total} out of 100`}>
          {score.total}
        </Text>
      </View>
      <Text style={styles.line}>{score.line}</Text>
      {climbed && (
        <View style={[styles.panel, styles.chart]} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2 * CHART_PAD)}>
          {width > 0 && <ProfileChart width={width} trace={world.trace} moments={moments} />}
        </View>
      )}
    </>
  );
  const items = (
    <>
      {short.length > 0 && (
        <>
          <Text style={[styles.section, wide && styles.first]}>To work on</Text>
          <View style={styles.panel}>
            {short.map((i, k) => (
              <View key={i.id} style={[styles.short, k > 0 && styles.edge]} accessible accessibilityLabel={`${i.label}: ${TONE_WORD[toneOf(i)]}, ${i.points} of ${i.of} points. ${i.said}. ${i.tip ?? ""} ${i.ref}`}>
                <View style={styles.shortTop}>
                  <Dot color={VERDICT_TINT[toneOf(i)]} />
                  <Text style={styles.label}>{i.label}</Text>
                  <Text style={styles.points}>{`${i.points} of ${i.of}`}</Text>
                </View>
                <Text style={styles.said}>{i.said}</Text>
                {i.tip ? <Text style={styles.tip}>{i.tip}</Text> : null}
                <Text style={styles.ref}>{i.ref}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {right.length > 0 && (
        <>
          <Text style={[styles.section, wide && short.length === 0 && styles.first]}>Done right</Text>
          <View style={styles.panel}>
            {right.map((i, k) => (
              <View key={i.id} style={[styles.row, k > 0 && styles.edge]} accessible accessibilityLabel={`${i.label}: ${i.said}`}>
                <Dot color={VERDICT_TINT.good} />
                <Text style={styles.rowLabel} numberOfLines={2}>
                  {i.label}
                </Text>
                <Text style={styles.value} numberOfLines={3}>
                  {i.said}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}

      {score.how === "DONE" && (
        <Text style={styles.note}>
          In the aircraft the work goes on: decide where to land, the nearest suitable airport, then brief the cabin, the passengers and the company.
        </Text>
      )}
    </>
  );

  const clear = { paddingTop: Math.max(PAGE_PAD, insets.top), paddingBottom: Math.max(PAGE_PAD, insets.bottom), paddingLeft: Math.max(PAGE_PAD, insets.left), paddingRight: Math.max(PAGE_PAD, insets.right) };
  return (
    <View style={[styles.dim, clear]}>
      <View style={[styles.card, wide && styles.cardWide]} accessibilityViewIsModal>
        {wide ? (
          <View style={styles.columns}>
            <ScrollView style={styles.column} contentContainerStyle={styles.bodyLeft} bounces={false}>
              {verdict}
            </ScrollView>
            <ScrollView style={styles.column} contentContainerStyle={styles.bodyRight} bounces={false}>
              {items}
            </ScrollView>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.body} bounces={false}>
            {verdict}
            {items}
          </ScrollView>
        )}
        <View style={[styles.buttons, wide && styles.buttonsWide]}>
          <PillButton small dark title="Exit" onPress={onExit} style={styles.button} />
          <PillButton small title="Fly again" onPress={onAgain} style={styles.button} />
        </View>
      </View>
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  dim: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.scrim,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "100%",
    backgroundColor: HOME.sheet,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME.edge,
    overflow: "hidden",
  },
  cardWide: {
    maxWidth: 900,
  },
  body: {
    padding: PAD,
  },
  columns: {
    flexDirection: "row",
    flexShrink: 1,
  },
  column: {
    flex: 1,
  },
  bodyLeft: {
    paddingVertical: PAD,
    paddingLeft: PAD,
    paddingRight: PAD / 2,
  },
  bodyRight: {
    paddingVertical: PAD,
    paddingLeft: PAD / 2,
    paddingRight: PAD,
  },
  kicker: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  headlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  headline: {
    flex: 1,
    color: HOME.text,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  total: {
    color: HOME.text,
    fontSize: 44,
    lineHeight: 48,
    fontWeight: "700",
    letterSpacing: -1,
  },
  line: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    marginTop: SPACING.xs,
  },
  panel: {
    backgroundColor: HOME.card,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    paddingHorizontal: SPACING.lg,
  },
  chart: {
    marginTop: SPACING.lg,
    paddingHorizontal: CHART_PAD,
    paddingVertical: SPACING.md,
    minHeight: 120,
  },
  section: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
  },
  first: {
    marginTop: 0,
  },
  edge: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  short: {
    paddingVertical: SPACING.md,
    gap: 3,
  },
  shortTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  label: {
    flex: 1,
    color: HOME.text,
    fontSize: 16,
    fontWeight: "600",
  },
  points: {
    color: HOME.text2,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  said: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 20,
    marginLeft: 22,
  },
  tip: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginLeft: 22,
  },
  ref: {
    color: HOME.text3,
    fontSize: 13,
    lineHeight: 18,
    marginLeft: 22,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 44,
    paddingVertical: 8,
  },
  rowLabel: {
    color: HOME.text,
    fontSize: 15,
    maxWidth: "46%",
    flexShrink: 0,
  },
  value: {
    flex: 1,
    color: HOME.text2,
    fontSize: 15,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  note: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 21,
    marginTop: SPACING.lg,
  },
  buttons: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  buttonsWide: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: PAD,
  },
  button: {
    flex: 1,
  },
}));
