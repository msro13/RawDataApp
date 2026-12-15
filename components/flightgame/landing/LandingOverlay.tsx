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
import Animated, { BounceIn, FadeOut, Keyframe, ZoomIn } from "react-native-reanimated";

import ReplayBubble from "@/components/flightgame/replay/ReplayBubble";
import { HOME, INK, LIGHT, SPACING, UI, VERDICT_TINT } from "@/components/flightgame/theme";
import { Dot, PillButton } from "@/components/ui/Ink";
import { gradient } from "@/components/ui/gradient";
import { touchdownWord } from "@/components/flightgame/feel";
import type { Stamp } from "@/sim/game/challengeFlow";

import type { FlareCue } from "./cue";
import type { ReportItem, Verdict } from "@/sim/game/score";

const BADGE = 150;
const STAMP_H = 112;
const CUE_H = 64;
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

// How the stamp comes, by the touchdown (15 Dec 2026, the user: a
// different animation for each landing): a soft one springs in, a firm one
// lands plainly, a bounce bounces in, a hard landing or a crash shakes.
const STAMP_SHAKE = new Keyframe({
  0: { opacity: 0, transform: [{ translateX: 0 }, { scale: 1.35 }] },
  18: { opacity: 1, transform: [{ translateX: 0 }, { scale: 1 }] },
  30: { transform: [{ translateX: -14 }, { scale: 1 }] },
  44: { transform: [{ translateX: 12 }, { scale: 1 }] },
  58: { transform: [{ translateX: -9 }, { scale: 1 }] },
  72: { transform: [{ translateX: 6 }, { scale: 1 }] },
  86: { transform: [{ translateX: -3 }, { scale: 1 }] },
  100: { opacity: 1, transform: [{ translateX: 0 }, { scale: 1 }] },
}).duration(520);

function stampEntering(word: string) {
  switch (word) {
    case "Greaser":
    case "Soft":
      return ZoomIn.springify().damping(10);
    case "Bounced":
      return BounceIn.duration(700);
    case "Hard landing":
    case "Crash":
      return STAMP_SHAKE;
    default:
      return ZoomIn.duration(220);
  }
}

// The touchdown's figure, stamped over the windshield as the aircraft rolls
// out (13 Dec 2026, the plan's "Fun and progression" row): its word and
// its load factor, the ranking's figure, once the peak is in
// (sim/game/challengeFlow.ts). Where the countdown stands.
export function TouchdownStamp({ stamp, centreY }: { stamp: Stamp; centreY?: number }) {
  const word = touchdownWord(stamp);
  return (
    <View pointerEvents="none" style={[styles.fill, centreY !== undefined && { justifyContent: "flex-start" }]}>
      <Animated.View
        entering={stampEntering(word)}
        exiting={FadeOut.duration(250)}
        style={[styles.stamp, centreY !== undefined && { marginTop: Math.max(0, centreY - STAMP_H / 2) }]}
        accessibilityLiveRegion="polite"
      >
        <Text style={styles.stampWord}>{word}</Text>
        {!stamp.crashed && <Text style={styles.stampG}>{stamp.g.toFixed(2)} g</Text>}
      </Animated.View>
    </View>
  );
}

// The flare cue (cue.ts), Base training's only help: FLARE, then RETARD,
// a word over the windshield where the stamp comes, never on the PFD.
export function FlareCueChip({ cue, centreY }: { cue: Exclude<FlareCue, null>; centreY?: number }) {
  return (
    <View pointerEvents="none" style={[styles.fill, centreY !== undefined && { justifyContent: "flex-start" }]}>
      <Animated.View
        key={cue}
        entering={ZoomIn.duration(160)}
        exiting={FadeOut.duration(150)}
        style={[styles.cue, centreY !== undefined && { marginTop: Math.max(0, centreY - CUE_H / 2) }]}
        accessibilityLiveRegion="assertive"
      >
        <Text style={styles.cueText}>{cue}</Text>
      </Animated.View>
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
  onReplay,
  actions,
}: {
  report: ScoredReport;
  best?: number | null; // the best before this landing
  newBest?: boolean; // its line in the Challenge's light
  subtitle?: string; // in place of the best: Statistics' date and setup
  kicker?: string; // the card's title
  footnote?: string; // under the figures: the Challenge's line for the ranking
  onFootnote?: () => void; // the line tapped: sign in, or send again
  onReplay?: () => void; // the landing just flown, seen from outside
  actions: ReportAction[];
}) {
  const accent = report.crashed ? HOME.red : report.score >= 75 ? HOME.green : report.score >= 40 ? HOME.orange : HOME.red;
  return (
    <View style={[styles.fill, styles.dim]}>
      <View style={styles.card} accessibilityViewIsModal>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.cardBody} bounces={false}>
          <Text style={styles.kicker}>{kicker}</Text>
          <View style={styles.gradeRow}>
            <Dot color={accent} size={14} />
            <Text style={styles.grade}>{report.grade}</Text>
          </View>
          <Text style={styles.score}>
            {report.score}
            <Text style={styles.outOf}> / 100</Text>
          </Text>
          <Text style={[styles.best, newBest && styles.sunlit]}>
            {subtitle ?? (newBest ? "New best!" : best !== null ? `Best ${best}` : "")}
          </Text>
          <ReportItems items={report.items} />
          {footnote ? (
            onFootnote ? (
              <Pressable onPress={onFootnote} hitSlop={8} accessibilityRole="button">
                {({ pressed }) => <Text style={[styles.footnote, styles.footnoteLink, pressed && styles.footnotePressed]}>{footnote}</Text>}
              </Pressable>
            ) : (
              <Text style={styles.footnote}>{footnote}</Text>
            )
          ) : null}
          {onReplay && <ReplayBubble onPress={onReplay} style={styles.replay} />}
        </ScrollView>
        <Buttons actions={actions} />
      </View>
    </View>
  );
}

// A report's figures, each with its verdict's dot: the landing's, or a
// memory item's with its reference.
export function ReportItems({ items }: { items: ReportItem[] }) {
  return (
    <View style={styles.items}>
      {items.map((i, k) => (
        <View key={i.label} style={[styles.item, k > 0 && styles.itemEdge]}>
          <Dot color={VERDICT_COLOUR[i.verdict]} />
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

// `kicker` and `sunset`: a Career level's card says its own name, without
// the Challenge's light (theme.ts's rule over INK).
export function HowToLand({ onStart, kicker = "The Challenge", sunset = true, contest }: { contest?: string; onStart: () => void; kicker?: string; sunset?: boolean }) {
  return (
    <View style={[styles.fill, styles.dim]}>
      <View style={[styles.card, sunset && gradient(LIGHT.sunset)]} accessibilityViewIsModal>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.cardBody} bounces={false}>
          <Text style={[styles.kicker, sunset && styles.sunlit]}>{kicker}</Text>
          <Text style={styles.howTitle}>How to land</Text>
          <View style={styles.steps}>
            {HOW_TO_LAND.map((s, k) => (
              <View key={s.title} style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{k + 1}</Text>
                </View>
                <View style={styles.stepWords}>
                  <Text style={styles.stepTitle}>{contest && k === 3 ? "Your challenge" : s.title}</Text>
                  <Text style={styles.stepText}>{contest && k === 3 ? contest : s.text}</Text>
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

export function Buttons({ actions }: { actions: ReportAction[] }) {
  return (
    <View style={styles.buttons}>
      {actions.map((a) => (
        <PillButton key={a.label} small dark={!a.primary} title={a.label} onPress={a.onPress} style={styles.button} />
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
    backgroundColor: UI.barGlass, // over the windshield's sky
    borderWidth: 2,
    borderColor: HOME.glassEdge,
    alignItems: "center",
    justifyContent: "center",
  },
  stamp: {
    height: STAMP_H,
    minWidth: 200,
    paddingHorizontal: 28,
    borderRadius: STAMP_H / 2,
    backgroundColor: UI.barGlass,
    borderWidth: 2,
    borderColor: HOME.glassEdge,
    alignItems: "center",
    justifyContent: "center",
  },
  cue: {
    height: CUE_H,
    paddingHorizontal: 26,
    borderRadius: CUE_H / 2,
    backgroundColor: UI.barGlass,
    borderWidth: 2,
    borderColor: HOME.text,
    alignItems: "center",
    justifyContent: "center",
  },
  cueText: {
    color: HOME.text,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: 3,
  },
  stampWord: {
    color: HOME.sunlit,
    fontSize: 20,
    fontWeight: "700",
  },
  stampG: {
    color: HOME.text,
    fontSize: 46,
    fontWeight: "800",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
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
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME.edge,
    overflow: "hidden",
  },
  // Level with the kicker.
  replay: {
    position: "absolute",
    top: 9,
    right: 12,
  },
  // The body scrolls in what the buttons leave of the card's height.
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardBody: {
    padding: 20,
    paddingBottom: SPACING.sm,
    alignItems: "center",
  },
  kicker: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  // The Challenge's own words, as on Home's card.
  sunlit: {
    color: HOME.sunlit,
  },
  gradeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginTop: 4,
  },
  grade: {
    flexShrink: 1,
    color: HOME.text,
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  score: {
    color: HOME.text,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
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
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    gap: SPACING.md,
  },
  itemEdge: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  label: {
    color: HOME.text,
    fontSize: 16,
    flexShrink: 1,
  },
  value: {
    color: HOME.text2,
    fontSize: 16,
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
    fontSize: 13,
  },
  footnote: {
    color: HOME.text2,
    fontSize: 15,
    marginTop: SPACING.md,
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
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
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
    fontSize: 17,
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
    paddingHorizontal: SPACING.sm,
  },
});
