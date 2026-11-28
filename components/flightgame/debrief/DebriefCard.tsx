// The approach's debrief on screen (sim/game/approach.ts makes it): the
// headline and its line, then each section's rows with a dot for how each
// went, and the limits they are judged on. Over the cockpit when an
// approach ends (DebriefOverlay, with Fly it again and Exit), and as a
// page from the Approach tab's log (app/debrief.tsx).
import React, { useEffect } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { HOME, SPACING } from "@/components/flightgame/theme";
import type { Debrief, Tone } from "@/sim/game/approach";

export const TONE_COLOUR: Record<Tone, string> = { good: HOME.green, fair: HOME.orange, poor: HOME.red, info: HOME.text2 };
const HEADLINE_COLOUR: Record<Tone, string> = { ...TONE_COLOUR, info: HOME.text };

// The limits the rows are judged on, in one line under them.
export const LIMITS_NOTE =
  "Stable by 1,000 ft in cloud or 500 ft when visual (FCTM): CONF FULL and the gear down, the speed target −5/+10 kt, " +
  "the localizer and glideslope within ½ dot, sink rate up to 1,000 fpm. The PM calls bank past 7° and pitch outside −2.5° to +10° too (FCOM).";

// The headline, its line and the sections. `setup`: the approach in words,
// under the kicker.
export function DebriefBody({ debrief, kicker = "Approach debrief", setup }: { debrief: Debrief; kicker?: string; setup?: string }) {
  return (
    <>
      <Text style={styles.kicker}>{kicker}</Text>
      {setup ? <Text style={styles.setup}>{setup}</Text> : null}
      <Text style={[styles.headline, { color: HEADLINE_COLOUR[debrief.tone] }]} accessibilityRole="header">
        {debrief.headline}
      </Text>
      <Text style={styles.line}>{debrief.line}</Text>
      {debrief.sections.map((s) => (
        <View key={s.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{s.title.toUpperCase()}</Text>
          <View style={styles.rows}>
            {s.rows.map((r, k) => (
              <View
                key={r.label}
                style={[styles.row, k > 0 && styles.rowEdge]}
                accessible
                accessibilityLabel={`${r.label}: ${r.value}. ${TONE_WORD[r.tone]}`}
              >
                <View style={[styles.dot, { backgroundColor: TONE_COLOUR[r.tone] }]} />
                <Text style={styles.label} numberOfLines={1}>
                  {r.label}
                </Text>
                <Text style={styles.value} numberOfLines={2}>
                  {r.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
      <Text style={styles.note}>{LIMITS_NOTE}</Text>
    </>
  );
}

const TONE_WORD: Record<Tone, string> = { good: "Good", fair: "Watch it", poor: "Out of limits", info: "" };

// Over the cockpit when the approach has ended: the debrief scrolls, the
// two buttons stay at the card's foot.
export function DebriefOverlay({ debrief, onAgain, onExit }: { debrief: Debrief; onAgain: () => void; onExit: () => void }) {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${debrief.headline}. ${debrief.line}`);
  }, [debrief]);
  return (
    <View style={styles.dim}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.body} bounces={false}>
          <DebriefBody debrief={debrief} />
        </ScrollView>
        <View style={styles.buttons}>
          <DebriefButton label="Exit" onPress={onExit} />
          <DebriefButton label="Fly it again" onPress={onAgain} primary />
        </View>
      </View>
    </View>
  );
}

export function DebriefButton({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
      ]}
    >
      <Text style={[styles.buttonText, !primary && styles.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dim: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    padding: SPACING.md,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "94%",
    backgroundColor: HOME.sheet,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME.edge,
    overflow: "hidden",
  },
  body: {
    padding: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  kicker: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  setup: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginTop: SPACING.xs,
  },
  headline: {
    fontSize: 28,
    fontWeight: "800",
    marginTop: SPACING.sm,
  },
  line: {
    color: HOME.text,
    fontSize: 17,
    lineHeight: 22,
    marginTop: 2,
  },
  section: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    color: HOME.text2,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.6,
    marginBottom: SPACING.xs + 2,
    marginLeft: SPACING.xs,
  },
  rows: {
    backgroundColor: HOME.card,
    borderRadius: 14,
    borderCurve: "continuous",
    paddingHorizontal: SPACING.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    paddingVertical: 8,
    gap: 10,
  },
  rowEdge: {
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
    flexShrink: 0,
    maxWidth: "50%",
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
    fontSize: 12,
    lineHeight: 16,
    marginTop: SPACING.md,
    marginHorizontal: SPACING.xs,
  },
  buttons: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.lg,
    paddingTop: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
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
  secondaryPressed: {
    opacity: 0.7, // HOME has no grey lighter than the button's own
  },
  primary: {
    backgroundColor: HOME.accent,
  },
  primaryPressed: {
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
