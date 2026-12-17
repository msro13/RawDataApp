// The Challenge's report, built around one number (13 Dec 2026, the plan's
// "Fun and progression" row): the touchdown's load factor, the ranking's
// figure, comes in first and large, with the touchdown's word; then the
// grade with its stars, the best, and one headline and one tip from the
// coach (coach.ts) rather than the whole table, which waits under
// Details. Its celebration goes by the landing (15 Dec 2026, the user;
// celebration.ts, Flourish.tsx): a Butter's burst of confetti, halo and
// glints, a Smooth landing's glints (confetti only for a new best or an
// award), a Firm one's thud, a bounce's hop, a hard landing's jolt and
// amber flash, a crash's shake; never confetti on a poor landing. Fly
// again is the first choice. Its way out is the round glass cross at the top-left
// (CloseButton; 13 Dec 2026, the user), Replay at the foot in Exit's
// former place. The approaches' and the drills' reports keep ReportCard.
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import { starsOf, touchdownWord } from "@/components/flightgame/feel";
import { reportFeel } from "@/components/flightgame/haptics";
import { HOME, INK, LIGHT, SPACING } from "@/components/flightgame/theme";
import Confetti from "@/components/ui/Celebration";
import { gradient } from "@/components/ui/gradient";
import { FEEL } from "@/data/feel";
import type { LandingReport, Touchdown } from "@/sim/game/landing";

import CloseButton from "./CloseButton";
import { CLOSE_SIZE } from "./CloseButton.types";
import { celebrationOf } from "./celebration";
import { EdgeFlash, Glints, Halo, useCardMotion } from "./Flourish";
import { coach } from "./coach";
import { Buttons, ReportItems, type ReportAction } from "./LandingOverlay";

const STAR_DELAY_MS = 260;
const BODY_PAD = 20;
const CLOSE_INSET = SPACING.md; // the cross from the card's corner
const STAR_STEP_MS = 150;

export default function ChallengeReport({
  report,
  touchdown,
  peakG,
  bounced,
  subtitle,
  newBest,
  celebrate = newBest,
  footnote,
  onFootnote,
  onClose,
  actions,
  replayTip = false,
  kicker = "The Challenge",
  stars: starsGiven,
  awards,
  share,
  extra,
  contest = false,
  sunset = true,
}: {
  report: LandingReport;
  touchdown: Touchdown;
  peakG: number;
  bounced: boolean;
  subtitle: string; // "New best!", the best before, or the first Challenge
  newBest: boolean; // the subtitle in the light
  // A new best, and also a level opened or a new rank
  // (progress/Awards.tsx), which leave the subtitle as it is: more
  // celebration on a good landing (celebration.ts), none on a poor one.
  celebrate?: boolean;
  footnote?: string; // the ranking's line
  onFootnote?: () => void;
  onClose: () => void; // the cross at the top-left: out of the game
  actions: ReportAction[];
  replayTip?: boolean;
  // The Career's and the Daily Challenge's (13 Dec 2026): the line over
  // the word, the stars by the level's own thresholds, and what the
  // landing earned (progress/Awards.tsx) under the grade.
  kicker?: string;
  stars?: number;
  awards?: React.ReactNode;
  share?: React.ReactNode;
  extra?: React.ReactNode;
  contest?: boolean;
  // The sunset's light: the Challenge's and the Daily's only (theme.ts's
  // rule over INK); a Career level's report is on a plain card.
  sunset?: boolean;
}) {
  const [details, setDetails] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hero, setHero] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const onHero = (e: LayoutChangeEvent) => { const l = e.nativeEvent.layout; setHero({ x: l.x, y: l.y, w: l.width, h: l.height }); };
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const crashed = report.crashed;
  const g = Math.round(peakG * 100) / 100;
  const word = touchdownWord({ g, bounced, crashed });
  const stars = starsGiven ?? starsOf(report.score, crashed);
  const words = coach(report, touchdown);
  if (contest && words.about === null) words.tip = "Compare the scores or try another landing in the same conditions.";
  const show = celebrationOf({ grade: report.grade, score: report.score, g, bounced, crashed, celebrate });
  const motion = useCardMotion(show.motion);
  useEffect(() => {
    if (show.haptic) reportFeel(show.haptic);
  }, [show.haptic]);
  return (
    <View style={[styles.fill, styles.dim]}>
      {show.flash && <EdgeFlash kind={show.flash} />}
      <Animated.View style={[styles.card, sunset ? gradient(LIGHT.sunset) : styles.plain, motion]} accessibilityViewIsModal onLayout={onLayout}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.body} bounces={false}>
          <Text style={[styles.kicker, !sunset && styles.plainKicker]} numberOfLines={1} adjustsFontSizeToFit>
            {kicker}
          </Text>
          <Animated.View entering={FadeIn.duration(200)}>
            <Text style={styles.word} accessibilityRole="header">
              {contest && !crashed && !bounced ? `${word} · ${g.toFixed(2)} g` : word}
            </Text>
          </Animated.View>
          {!crashed && (
            <View onLayout={onHero}>
              {show.halo && <Halo kind={show.halo} sunset={sunset} size={Math.max(hero.w, hero.h) * 1.9} />}
              <Animated.Text entering={ZoomIn.springify().damping(12)} style={styles.hero} accessibilityLabel={contest ? `${report.score} out of 100` : `${g.toFixed(2)} g`}>
                {contest ? report.score : g.toFixed(2)}
                <Text style={styles.heroUnit}>{contest ? "/100" : " g"}</Text>
              </Animated.Text>
            </View>
          )}
          <View style={styles.starRow} accessibilityLabel={`${stars} of 3 stars`}>
            {[0, 1, 2].map((k) => (
              <Animated.View key={k} entering={ZoomIn.delay(STAR_DELAY_MS + k * STAR_STEP_MS).springify()}>
                <MaterialIcons name={k < stars ? "star" : "star-border"} size={34} color={k < stars ? (sunset ? INK.sunlit : INK.text) : INK.text3} />
              </Animated.View>
            ))}
          </View>
          {!contest && <Text style={styles.grade}>
            {report.grade} · {report.score}
            <Text style={styles.outOf}> / 100</Text>
          </Text>}
          {extra}
          {subtitle ? <Text style={[styles.best, newBest && (sunset ? styles.sunlit : styles.plainBest)]}>{subtitle}</Text> : null}
          {awards}

          <Animated.View entering={FadeInDown.delay(STAR_DELAY_MS + 3 * STAR_STEP_MS).duration(260)} style={styles.coach}>
            <Text style={styles.headline}>{words.headline}</Text>
            <Text style={styles.tip}>{words.tip}</Text>
          </Animated.View>

          {footnote ? (
            onFootnote ? (
              <Pressable onPress={onFootnote} hitSlop={8} accessibilityRole="button">
                {({ pressed }) => <Text style={[styles.footnote, styles.footnoteLink, pressed && styles.pressed]}>{footnote}</Text>}
              </Pressable>
            ) : (
              <Text style={styles.footnote}>{footnote}</Text>
            )
          ) : null}

          <Pressable
            onPress={() => setDetails((d) => !d)}
            accessibilityRole="button"
            accessibilityState={{ expanded: details }}
            hitSlop={8}
            style={({ pressed }) => [styles.detailsRow, pressed && styles.pressed]}
          >
            <Text style={styles.detailsText}>Details</Text>
            <MaterialIcons name={details ? "expand-less" : "expand-more"} size={22} color={INK.text2} />
          </Pressable>
          {details && <ReportItems items={report.items} />}
        </ScrollView>
        {replayTip && (
          <Text style={styles.replayTip}>Tap <Text style={{ fontWeight: "700" }}>Replay</Text> to watch your landing from outside the aircraft.</Text>
        )}
        <Buttons actions={actions} />
        {share ? <View style={{ position: "absolute", top: CLOSE_INSET, right: CLOSE_INSET }}>{share}</View> : null}
        <CloseButton onPress={onClose} style={styles.close} />
        {show.glints > 0 && hero.w > 0 && <Glints count={show.glints} x={hero.x + hero.w / 2} y={hero.y + hero.h / 2} w={hero.w} h={hero.h} />}
        {show.confetti === "burst" && hero.w > 0 && (
          <Confetti width={size.w} height={size.h} count={FEEL.celebration.burst} burst={{ x: hero.x + hero.w / 2, y: hero.y + hero.h / 2 }} />
        )}
        {show.confetti === "rain" && <Confetti width={size.w} height={size.h} count={FEEL.celebration.rain} />}
      </Animated.View>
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
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "92%",
    backgroundColor: HOME.sheet,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME.edge,
    overflow: "hidden",
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  body: {
    padding: BODY_PAD,
    paddingBottom: SPACING.sm,
    alignItems: "center",
  },
  // Clear of the cross at the top left, either side so it stays centred.
  kicker: {
    alignSelf: "stretch",
    paddingHorizontal: CLOSE_INSET + CLOSE_SIZE - BODY_PAD + SPACING.sm,
    textAlign: "center",
    color: HOME.sunlit,
    fontSize: 15,
    fontWeight: "600",
  },
  sunlit: {
    color: HOME.sunlit,
  },
  close: {
    position: "absolute",
    top: CLOSE_INSET,
    left: CLOSE_INSET,
  },
  plain: {
    backgroundColor: INK.card,
  },
  plainKicker: {
    color: HOME.text2,
  },
  plainBest: {
    color: HOME.text,
    fontWeight: "600",
  },
  word: {
    color: HOME.text,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
    marginTop: 6,
    textAlign: "center",
  },
  hero: {
    color: HOME.text,
    fontSize: 72,
    fontWeight: "800",
    letterSpacing: -2,
    fontVariant: ["tabular-nums"],
    lineHeight: 80,
  },
  heroUnit: {
    color: HOME.text2,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: 0,
  },
  starRow: {
    flexDirection: "row",
    gap: 4,
    marginTop: 2,
  },
  grade: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  outOf: {
    color: HOME.text2,
    fontWeight: "500",
  },
  best: {
    color: HOME.text2,
    fontSize: 15,
    marginTop: 2,
    textAlign: "center",
  },
  coach: {
    alignSelf: "stretch",
    backgroundColor: INK.litInset,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    gap: 6,
  },
  headline: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  tip: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 21,
  },
  replayTip: {
    color: INK.text,
    fontSize: 15,
    lineHeight: 20,
    paddingHorizontal: BODY_PAD,
    paddingTop: SPACING.sm,
    textAlign: "center",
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
  pressed: {
    opacity: 0.6,
  },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: SPACING.md,
    paddingVertical: 4,
  },
  detailsText: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "600",
  },
});
