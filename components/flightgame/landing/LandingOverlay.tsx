// The landing game over the cockpit: the 3, 2, 1, GO countdown while the
// aircraft holds still on the glideslope, and 8 s after the touchdown the
// report: the grade and score, the best so far, each touchdown figure with
// how it went, and Fly again or Exit. Statistics opens a past landing's
// report on the same card, with its date and setup, and Close. A failure's
// memory-item debrief uses the same card, with each item's reference.
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { HOME, SPACING } from "@/components/flightgame/theme";
import type { ReportItem, Verdict } from "@/sim/game/score";

const BADGE = 150;
// "info": shown, not judged (a memory item that does not apply).
const VERDICT_COLOUR: Record<Verdict, string> = { good: HOME.green, fair: HOME.orange, poor: HOME.red, info: HOME.text3 };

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
  actions,
}: {
  report: ScoredReport;
  best?: number | null; // the best before this landing
  newBest?: boolean;
  subtitle?: string; // in place of the best: Statistics' date and setup
  kicker?: string; // the card's title
  footnote?: string; // under the figures: the Challenge's line for the ranking
  actions: ReportAction[];
}) {
  const accent = report.crashed ? HOME.red : report.score >= 75 ? HOME.green : report.score >= 40 ? HOME.orange : HOME.red;
  return (
    <View style={[styles.fill, styles.dim]}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.cardBody} bounces={false}>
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
          {footnote ? <Text style={styles.footnote}>{footnote}</Text> : null}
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
                <Text style={[styles.buttonText, !a.primary && styles.buttonTextSecondary]}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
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
