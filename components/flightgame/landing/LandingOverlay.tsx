// The landing game over the cockpit: the 3, 2, 1, GO countdown while the
// aircraft holds still on the glideslope, and 5 s after the touchdown the
// report: the grade and score, the best so far, each touchdown figure with
// how it went, and Fly again or Exit. The card itself (Debrief) is the low
// visibility training's too (lowvis/LowVisDebrief.tsx).
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { HOME, SPACING } from "@/components/flightgame/theme";
import type { LandingReport, ReportItem, Verdict } from "@/sim/game/landing";

const BADGE = 150;
export const VERDICT_COLOUR: Record<Verdict, string> = { good: HOME.green, fair: HOME.orange, poor: HOME.red };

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

// A debrief over the cockpit: what it is, the verdict in its colour, the
// figures with how each went, and the two ways on.
export function Debrief({
  kicker,
  title,
  sentence,
  accent,
  children,
  items,
  onAgain,
  onExit,
}: {
  kicker: string;
  title: string;
  sentence?: boolean; // the title is a few words, not a grade: smaller
  accent: string;
  children?: React.ReactNode; // between the title and the figures
  items: ReportItem[];
  onAgain: () => void;
  onExit: () => void;
}) {
  return (
    <View style={[styles.fill, styles.dim]}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.cardBody} bounces={false}>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text style={[styles.grade, sentence && styles.sentence, { color: accent }]}>{title}</Text>
          {children}
          <View style={styles.items}>
            {items.map((i, k) => (
              <View key={i.label} style={[styles.item, k > 0 && styles.itemEdge]}>
                <View style={[styles.dot, { backgroundColor: VERDICT_COLOUR[i.verdict] }]} />
                <Text style={styles.label} numberOfLines={1}>
                  {i.label}
                </Text>
                <Text style={styles.value} numberOfLines={1}>
                  {i.value}
                </Text>
              </View>
            ))}
          </View>
          <View style={styles.buttons}>
            <Pressable
              onPress={onExit}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
            >
              <Text style={styles.buttonText}>Exit</Text>
            </Pressable>
            <Pressable
              onPress={onAgain}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressedPrimary]}
            >
              <Text style={styles.buttonText}>Fly again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export function ReportCard({
  report,
  best,
  newBest,
  onAgain,
  onExit,
}: {
  report: LandingReport;
  best: number | null; // the best before this landing
  newBest: boolean;
  onAgain: () => void;
  onExit: () => void;
}) {
  const accent = report.crashed ? HOME.red : report.score >= 75 ? HOME.green : report.score >= 40 ? HOME.orange : HOME.red;
  return (
    <Debrief kicker="Landing report" title={report.grade} accent={accent} items={report.items} onAgain={onAgain} onExit={onExit}>
      <Text style={styles.score}>
        {report.score}
        <Text style={styles.outOf}> / 100</Text>
      </Text>
      <Text style={styles.best}>{newBest ? "New best!" : best !== null ? `Best ${best}` : ""}</Text>
    </Debrief>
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
    backgroundColor: "rgba(0, 0, 0, 0.55)",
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
  cardBody: {
    padding: SPACING.lg,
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
    textAlign: "center",
  },
  sentence: {
    fontSize: 28,
    lineHeight: 33,
    marginTop: SPACING.sm,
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
  buttons: {
    flexDirection: "row",
    alignSelf: "stretch",
    gap: SPACING.sm,
    marginTop: SPACING.lg,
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
  buttonText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "600",
  },
});
