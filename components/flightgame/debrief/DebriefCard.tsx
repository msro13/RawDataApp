// The approach's debrief on screen (sim/game/approach.ts makes it): the
// headline, a dot beside it for how it went, and its line, then each
// section's rows with a dot each, and the limits they are judged on. Over the cockpit when an
// approach ends (DebriefOverlay, with Fly it again and Exit), and as a
// page from the Approach tab's log (app/debrief.tsx). After a landing a
// bubble over the cockpit's opens its replay (replay/ReplayOverlay.tsx).
import React, { useEffect } from "react";
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from "react-native";
import type { EdgeInsets } from "react-native-safe-area-context";

import ReplayBubble from "@/components/flightgame/replay/ReplayBubble";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { Dot, PillButton } from "@/components/ui/Ink";
import type { Debrief, Tone } from "@/sim/game/approach";


// The limits the rows are judged on, in one line under them.
export const LIMITS_NOTE =
  "Stable by 1,000 ft in cloud or 500 ft when visual (FCTM): CONF FULL and the gear down, the speed target −5/+10 kt, " +
  "the localizer and glideslope within ½ dot, sink rate up to 1,000 fpm. The PM calls bank past 7° and pitch outside −2.5° to +10° too (FCOM).";

// The headline, its line and the sections. `setup`: the approach in words,
// under the kicker. `extra`: a match's comparison and the invitation, under
// the headline, clear of the replay's bubble at the top.
export function DebriefBody({ debrief, kicker = "Approach debrief", setup, extra }: { debrief: Debrief; kicker?: string; setup?: string; extra?: React.ReactNode }) {
  const { VERDICT_TINT } = useLook();
  const styles = useStyles();
  return (
    <>
      <Text style={styles.kicker}>{kicker}</Text>
      {setup ? <Text style={styles.setup}>{setup}</Text> : null}
      <View style={styles.headlineRow}>
        {debrief.tone === "info" ? null : <Dot color={VERDICT_TINT[debrief.tone]} size={14} />}
        <Text style={styles.headline} accessibilityRole="header">
          {debrief.headline}
        </Text>
      </View>
      <Text style={styles.line}>{debrief.line}</Text>
      {extra}
      {debrief.sections.map((s) => (
        <View key={s.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{s.title}</Text>
          <View style={styles.rows}>
            {s.rows.map((r, k) => (
              <View
                key={r.label}
                style={[styles.row, k > 0 && styles.rowEdge]}
                accessible
                accessibilityLabel={`${r.label}: ${r.value}. ${TONE_WORD[r.tone]}`}
              >
                <Dot color={VERDICT_TINT[r.tone]} />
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
// two buttons stay at the card's foot. A long one stops short of the Dynamic
// Island and the home indicator (`insets`).
export function DebriefOverlay({ insets, debrief, onReplay, onAgain, onExit, extra }: { insets: EdgeInsets; extra?: React.ReactNode; debrief: Debrief; onReplay?: () => void; onAgain: () => void; onExit: () => void }) {
  const styles = useStyles();
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${debrief.headline}. ${debrief.line}`);
  }, [debrief]);
  return (
    <View style={[styles.dim, { paddingTop: Math.max(SPACING.md, insets.top), paddingBottom: Math.max(SPACING.md, insets.bottom) }]}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.body} bounces={false}>
          <DebriefBody debrief={debrief} extra={extra} />
          {onReplay && <ReplayBubble onPress={onReplay} style={styles.replay} />}
        </ScrollView>
        <View style={styles.buttons}>
          <PillButton small dark title="Exit" onPress={onExit} style={styles.button} />
          <PillButton small title="Fly it again" onPress={onAgain} style={styles.button} />
        </View>
      </View>
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  dim: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.scrim,
    paddingHorizontal: SPACING.md,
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
  body: {
    padding: 20,
  },
  // Level with the kicker.
  replay: {
    position: "absolute",
    top: 9,
    right: 12,
  },
  kicker: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  setup: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginTop: SPACING.xs,
  },
  headlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  headline: {
    flexShrink: 1,
    color: HOME.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  line: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    marginTop: SPACING.xs,
  },
  section: {
    marginTop: SPACING.xl,
  },
  sectionTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginBottom: SPACING.sm,
  },
  rows: {
    backgroundColor: HOME.card,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    paddingHorizontal: SPACING.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 46,
    paddingVertical: 8,
    gap: SPACING.md,
  },
  rowEdge: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  label: {
    color: HOME.text,
    fontSize: 16,
    flexShrink: 0,
    maxWidth: "50%",
  },
  value: {
    flex: 1,
    color: HOME.text2,
    fontSize: 16,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  note: {
    color: HOME.text3,
    fontSize: 13,
    lineHeight: 18,
    marginTop: SPACING.md,
  },
  buttons: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  button: {
    flex: 1,
  },
}));
