// The landing game over the cockpit: the first time, how to land (28 Nov
// 2026, the user: the Challenge first, so a new pilot is told what to do);
// the 3, 2, 1, GO countdown while the aircraft holds still on the
// glideslope, and 8 s after the touchdown the report: the grade and score,
// the best so far, each touchdown figure with how it went, the Challenge's
// line for the ranking, and Fly it again, Ranking or Exit, held at the card's
// foot while the rest scrolls (in landscape they were below the fold).
// Statistics opens a past landing's report on the same card, with its date
// and setup, and Close. A failure's memory-item debrief uses the same
// card, with each item's reference.
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { HOME, SPACING, VERDICT_TINT } from "@/components/flightgame/theme";
import type { ReportItem, Verdict } from "@/sim/game/score";

const BADGE = 150;
// "info": shown, not judged (a memory item that does not apply).
const VERDICT_COLOUR: Record<Verdict, string> = VERDICT_TINT;

// centreY: where its middle goes, from the top (default: the middle).
export function Countdown({ count, centreY }: { count: number; centreY?: number }) {
  const size = centreY === undefined ? BADGE : Math.min(BADGE, Math.max(80, centreY * 1.2));
  return (
    <View pointerEvents="none" style={[styles.fill, centreY !== undefined && { justifyContent: "flex-start" }]}>
      <View
        style={[
          styles.countBadge,
          { width: size, height: size, borderRadius: size / 2 },
          centreY !== undefined && { marginTop: Math.max(0, centreY - size / 2) },
        ]}
        accessibilityLiveRegion="assertive"
      >
        <Text style={[styles.countText, { fontSize: size * 0.53 }, count === 0 && { color: HOME.green, fontSize: size * 0.42 }]}>
          {count === 0 ? "GO" : String(count)}
        </Text>
      </View>
    </View>
  );
}

export type ReportAction = { label: string; onPress: () => void; primary?: boolean };

// A scored report: the landing's, or a failure's memory items
// (sim/failures/assess.ts), whose rows give their FCOM or QRH page.
export type ScoredReport = { score: number; grade: string; crashed: boolean; items: ReportItem[] };

export function ReportCard({
  report,
  best = null,
  newBest = false,
  subtitle,
  kicker = "Landing report",
  footnote,
  onFootnote,
  actions,
}: {
  report: ScoredReport;
  best?: number | null; // the best before this landing
  newBest?: boolean;
  subtitle?: string; // in place of the best: Statistics' date and setup
  kicker?: string; // the card's title
  footnote?: string; // under the figures: the Challenge's line for the ranking
  onFootnote?: () => void; // the line tapped: sign in, or send again
  actions: ReportAction[];
}) {
  const accent = report.crashed ? HOME.red : report.score >= 75 ? HOME.green : report.score >= 40 ? HOME.orange : HOME.red;
  return (
    <View style={[styles.fill, styles.dim]}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.cardBody} bounces={false}>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text style={[styles.grade, { color: accent }]}>{report.grade}</Text>
          <Text style={styles.score}>
            {report.score}
            <Text style={styles.outOf}> / 100</Text>
          </Text>
          <Text style={styles.best}>
            {subtitle ?? (newBest ? "New best!" : best !== null ? `Best ${best}` : "")}
          </Text>
          <View style={styles.items}>
            {report.items.map((i, k) => (
              <View key={i.label} style={[styles.item, k > 0 && styles.itemEdge]}>
                <View style={[styles.dot, { backgroundColor: VERDICT_COLOUR[i.verdict] }]} />
                {i.ref ? (
                  <View style={styles.labelCol}>
                    <Text style={styles.label}>{i.label}</Text>
                    <Text style={styles.ref}>{i.ref}</Text>
                  </View>
                ) : (
                  <Text style={styles.label} numberOfLines={1}>
                    {i.label}
                  </Text>
                )}
                <Text style={[styles.value, i.ref ? styles.valueWrap : null]} numberOfLines={i.ref ? 2 : 1}>
                  {i.value}
                </Text>
              </View>
            ))}
          </View>
          {footnote ? (
            onFootnote ? (
              <Pressable onPress={onFootnote} hitSlop={8} accessibilityRole="button">
                {({ pressed }) => <Text style={[styles.footnote, styles.footnoteLink, pressed && styles.footnotePressed]}>{footnote}</Text>}
              </Pressable>
            ) : (
              <Text style={styles.footnote}>{footnote}</Text>
            )
          ) : null}
        </ScrollView>
        <Buttons actions={actions} />
      </View>
    </View>
  );
}

// Before the first Challenge's countdown: what to do, in four steps, and
// Start.
const HOW_TO_LAND: { title: string; text: string }[] = [
  { title: "Stay on the glideslope", text: "You start at 400 ft on the ILS, the speed held for you. Small, gentle stick inputs keep you on it." },
  { title: "Flare at 30 ft", text: "Pull back gently as the callouts reach 30, to raise the nose and slow the descent." },
  {
    title: "Retard",
    text: "At “RETARD”, pull the thrust levers to idle: the ground spoilers, armed for you, come out, and the autobrake with them.",
  },
  { title: "Touch down softly", text: "In the touchdown zone, on the centreline. The softest touchdown, the lowest g, tops the ranking." },
];

export function HowToLand({ onStart }: { onStart: () => void }) {
  return (
    <View style={[styles.fill, styles.dim]}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.cardBody} bounces={false}>
          <Text style={styles.kicker}>The Challenge</Text>
          <Text style={styles.howTitle}>How to land</Text>
          <View style={styles.steps}>
            {HOW_TO_LAND.map((s, k) => (
              <View key={s.title} style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{k + 1}</Text>
                </View>
                <View style={styles.stepWords}>
                  <Text style={styles.stepTitle}>{s.title}</Text>
                  <Text style={styles.stepText}>{s.text}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
        <Buttons actions={[{ label: "Start", onPress: onStart, primary: true }]} />
      </View>
    </View>
  );
}

function Buttons({ actions }: { actions: ReportAction[] }) {
  return (
    <View style={styles.buttons}>
      {actions.map((a) => (
        <Pressable
          key={a.label}
          onPress={a.onPress}
          accessibilityRole="button"
          style={({ pressed }) =>
            a.primary
              ? [styles.button, styles.primary, pressed && styles.pressedPrimary]
              : [styles.button, styles.secondary, pressed && styles.pressed]
          }
        >
          <Text style={[styles.buttonText, !a.primary && styles.buttonTextSecondary]} numberOfLines={1} adjustsFontSizeToFit>
            {a.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  dim: {
    backgroundColor: HOME.scrim,
    padding: SPACING.md,
  },
  countBadge: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderWidth: 2,
    borderColor: HOME.glassEdge,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    color: HOME.text,
    fontSize: 80,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "90%",
    backgroundColor: HOME.sheet,
    borderRadius: HOME.cardRadius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME.edge,
    overflow: "hidden",
  },
  // The body scrolls in what the buttons leave of the card's height.
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardBody: {
    padding: SPACING.lg,
    paddingBottom: SPACING.sm,
    alignItems: "center",
  },
  kicker: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  grade: {
    fontSize: 40,
    fontWeight: "800",
    marginTop: 4,
  },
  score: {
    color: HOME.text,
    fontSize: 34,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  outOf: {
    color: HOME.text2,
    fontSize: 18,
    fontWeight: "600",
  },
  best: {
    color: HOME.text2,
    fontSize: 15,
    marginTop: 2,
    minHeight: 20,
    textAlign: "center",
  },
  items: {
    alignSelf: "stretch",
    backgroundColor: HOME.card,
    borderRadius: 14,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    gap: 10,
  },
  itemEdge: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  label: {
    color: HOME.text,
    fontSize: 15,
    flexShrink: 1,
  },
  value: {
    color: HOME.text2,
    fontSize: 15,
    marginLeft: "auto",
    fontVariant: ["tabular-nums"],
  },
  valueWrap: {
    maxWidth: "42%",
    textAlign: "right",
  },
  labelCol: {
    flexShrink: 1,
    gap: 1,
  },
  ref: {
    color: HOME.text3,
    fontSize: 12,
  },
  footnote: {
    color: HOME.text2,
    fontSize: 14,
    marginTop: SPACING.sm,
    textAlign: "center",
  },
  footnoteLink: {
    color: HOME.accent,
    fontWeight: "600",
  },
  footnotePressed: {
    opacity: 0.6,
  },
  howTitle: {
    color: HOME.text,
    fontSize: 28,
    fontWeight: "700",
    marginTop: 4,
  },
  steps: {
    alignSelf: "stretch",
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  step: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: HOME.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    color: HOME.onAccent,
    fontSize: 15,
    fontWeight: "700",
  },
  stepWords: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "600",
  },
  stepText: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  // Held at the card's foot, under the scrolling body.
  buttons: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.lg,
    paddingTop: SPACING.md,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: {
    backgroundColor: HOME.field,
  },
  primary: {
    backgroundColor: HOME.accent,
  },
  pressed: {
    backgroundColor: HOME.cardPressed,
  },
  pressedPrimary: {
    backgroundColor: HOME.accentPressed,
  },
  // On the accent, dark; on the secondary button's dark field, white.
  buttonTextSecondary: {
    color: HOME.text,
  },
  buttonText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "600",
  },
});
