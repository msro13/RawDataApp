// The landing game's report (the Challenge's, the Daily's, a Career
// level's, a match's), a full page on black since 23 Dec 2026 (the user
// chose the design; a card over the cockpit before): the touchdown's word
// and its load factor, the ranking's figure, with the stars and the best;
// the flare as flown over the runway with where the wheels touched
// (RunwayPicture.tsx, the page's one light); the coach's headline and tip
// (coach.ts); then the score and what cost points, the costliest first,
// every figure a tap away, and the ranking's line with the way to the
// board. The report's second verdict (Butter, Smooth, Firm, Hard, by the
// score) is not shown since: it could contradict the touchdown's word. A
// tail strike is that word, large and red, over a smaller load factor, and
// first in the advice and the costs (28 Dec 2026, the user). In
// landscape and on a wide window, two columns: the landing, then what to
// make of it.
// Its celebration goes by the landing (15 Dec 2026, the user;
// celebration.ts, Flourish.tsx): a Butter's burst of confetti and glints, a
// Smooth landing's glints (confetti only for a new best or an award), a
// Firm one's thud, a bounce's hop, a hard landing's jolt and amber flash,
// a crash's shake; never confetti on a poor landing. Try again (Fly again until
// 27 Dec 2026, the user) is the first choice. Its way out is the round glass cross at the top-left
// (CloseButton; 13 Dec 2026, the user), Challenge a colleague the one
// opposite, Replay at the foot in Exit's former place. The approaches' and
// the drills' reports keep ReportCard.
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";
import type { EdgeInsets } from "react-native-safe-area-context";

import { starsOf, touchdownWord } from "@/components/flightgame/feel";
import { reportFeel } from "@/components/flightgame/haptics";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import Confetti from "@/components/ui/Celebration";
import { Dot, PillButton, TextLink } from "@/components/ui/Ink";
import { FEEL, MAX_STARS } from "@/data/feel";
import { struckTail, type LandingReport, type Touchdown } from "@/sim/game/landing";
import type { ReplayTrack } from "@/sim/game/replay";

import CloseButton from "./CloseButton";
import { celebrationOf } from "./celebration";
import { EdgeFlash, Glints, useCardMotion } from "./Flourish";
import { coach } from "./coach";
import { ReportItems, type ReportAction } from "./LandingOverlay";
import RunwayPicture from "./RunwayPicture";
import { costsOf, glowOf, PICTURE_H, type Cost } from "./runwayTrace";

export const TOP_BUTTON = 44; // the cross's and the share button's diameter
const STAR_DELAY_MS = 260;
const STAR_STEP_MS = 90;
const STAR = 22; // five across, beside the figure
const COLUMN_MAX = 560; // one column, on an iPad
const COLUMNS_MAX = 1000; // two
const COLUMNS_MIN_W = 600; // a window this wide, and wider than high, has two
const LEFT_SHARE = 0.54; // of the two, the picture's
const HERO_MAX = 100;
const HERO_EM = 2.4; // "1.17 g"'s width by its size
const STARS_W = MAX_STARS * STAR + 6; // the stars' and the best's room beside it
const WORD_H = 30;
const SHORT_BEST = 18; // characters: a longer line goes under the figure
const STRUCK_HERO = 0.6; // the load factor under "Tail strike", of its own size
const COSTS_SHOWN = 4;
const REPLAY_W = 128;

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
  track = null,
  flareFt = 30,
  ghost = null,
  earlier = [],
  onRanking,
  words: wordsGiven,
  detailed = false,
  insets,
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
  onFootnote?: () => void; // the line tapped: sign in, or send again
  onRanking?: () => void; // the board
  onClose: () => void; // the cross at the top-left: out of the game
  actions: ReportAction[];
  replayTip?: boolean;
  // The Career's and the Daily Challenge's (13 Dec 2026): the line over
  // the word, the stars by the level's own thresholds, and what the
  // landing earned (progress/Awards.tsx) under the tip.
  kicker?: string;
  stars?: number;
  awards?: React.ReactNode;
  share?: React.ReactNode; // the button at the top right, TOP_BUTTON across
  extra?: React.ReactNode;
  contest?: boolean; // a match: the score is the figure, its comparison first
  // The sunset's light: the Challenge's and the Daily's only (theme.ts's
  // rule over INK); a Career level's is white.
  sunset?: boolean;
  track?: ReplayTrack | null; // the landing's film: the flare's path
  flareFt?: number; // where the aircraft flown begins its flare
  ghost?: ReplayTrack | null; // the best score's before it
  earlier?: readonly { distM: number; centreM: number }[]; // touchdowns before it
  // In the coach's place: a colleague's landing is not the reader's to
  // work on (app/duel.tsx).
  words?: { headline: string; tip: string };
  detailed?: boolean; // every figure shown from the start
  insets: EdgeInsets;
}) {
  const { INK, VERDICT_TINT } = useLook();
  const styles = useStyles();
  const [all, setAll] = useState(detailed);
  const { width, height } = useWindowDimensions();
  const [figure, setFigure] = useState({ x: 0, y: 0, w: 0, h: 0 }); // on the screen
  const figureRef = useRef<React.ComponentRef<typeof View>>(null);
  const onFigure = () => figureRef.current?.measureInWindow((x, y, w, h) => setFigure({ x, y, w, h }));
  const crashed = report.crashed;
  const g = Math.round(peakG * 100) / 100;
  const struck = struckTail(report) && !crashed;
  const word = touchdownWord({ g, bounced, crashed, tailStrike: struck });
  const stars = starsGiven ?? starsOf(report.score, crashed);
  const coaching = coach(report, touchdown, flareFt);
  const words = wordsGiven ?? coaching;
  if (contest && coaching.about === null) coaching.tip = "Compare the scores or try another landing in the same conditions.";
  const show = celebrationOf({ grade: report.grade, score: report.score, g, bounced, crashed, tailStrike: struck, celebrate });
  const motion = useCardMotion(show.motion);
  useEffect(() => {
    if (show.haptic) reportFeel(show.haptic);
  }, [show.haptic]);

  const wide = width >= COLUMNS_MIN_W && width > height;
  const pad = {
    paddingTop: insets.top + (wide ? SPACING.md : SPACING.xs),
    paddingBottom: Math.max(insets.bottom, SPACING.lg),
    paddingLeft: Math.max(insets.left, wide ? INK.margin : 0),
    paddingRight: Math.max(insets.right, wide ? INK.margin : 0),
  };
  const across = Math.min(width - pad.paddingLeft - pad.paddingRight, wide ? COLUMNS_MAX : COLUMN_MAX);
  const leftW = wide ? Math.round((across - SPACING.xl) * LEFT_SHARE) : across;
  const heroW = wide ? leftW - TOP_BUTTON - SPACING.md : across - 2 * INK.margin;
  // In two columns the figure also leaves the picture its height.
  const heroH = wide ? height - pad.paddingTop - pad.paddingBottom - WORD_H - PICTURE_H : HERO_MAX * 2;
  const heroSize = Math.round((struck ? STRUCK_HERO : 1) * Math.min(HERO_MAX, (heroW - STARS_W) / HERO_EM, Math.max(56, heroH / 1.1)));
  const roomy = !wide && width >= COLUMNS_MIN_W; // an iPad upright
  const bestInRow = subtitle.length <= SHORT_BEST;

  const best = subtitle ? (
    <Text style={[styles.best, bestInRow && styles.bestInRow, newBest && { color: sunset ? INK.sunlit : INK.text, fontWeight: "600" }]}>{subtitle}</Text>
  ) : null;
  const hero = (
    <View style={!wide && styles.margins}>
      <Animated.View entering={FadeIn.duration(200)}>
        <Text
          style={[styles.word, crashed && { fontSize: heroSize * 0.6, lineHeight: heroSize * 0.7 }, struck && styles.struck, struck && { color: VERDICT_TINT.poor }]}
          numberOfLines={struck ? 1 : undefined}
          adjustsFontSizeToFit={struck}
          accessibilityRole="header"
        >
          {contest && !crashed && !bounced ? `${word} · ${g.toFixed(2)} g` : word}
        </Text>
      </Animated.View>
      <View style={styles.heroRow}>
        {crashed ? <View /> : (
          <View ref={figureRef} collapsable={false} onLayout={onFigure} style={styles.figure}>
            <Animated.Text
              entering={ZoomIn.springify().damping(12)}
              style={[styles.hero, { fontSize: heroSize, lineHeight: heroSize * 1.06, letterSpacing: -0.04 * heroSize }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1}
              accessibilityLabel={contest ? `${report.score} out of 100` : `${g.toFixed(2)} g`}
            >
              {contest ? report.score : g.toFixed(2)}
              <Text style={[styles.heroUnit, { fontSize: heroSize * 0.32, lineHeight: heroSize * 0.36 }]}>{contest ? " /100" : " g"}</Text>
            </Animated.Text>
          </View>
        )}
        <View style={[styles.starCol, !(bestInRow && best) && styles.starsAlone]}>
          <View style={styles.starRow} accessible accessibilityLabel={`${stars} of ${MAX_STARS} stars`}>
            {FEEL.stars.map((_, k) => (
              <Animated.View key={k} entering={ZoomIn.delay(STAR_DELAY_MS + k * STAR_STEP_MS).springify()}>
                <MaterialIcons name={k < stars ? "star" : "star-border"} size={STAR} color={k < stars ? (sunset ? INK.sunlit : INK.text) : INK.text3} />
              </Animated.View>
            ))}
          </View>
          {bestInRow && best}
        </View>
      </View>
      {!bestInRow && best}
    </View>
  );
  const picture = (
    <RunwayPicture
      width={roomy ? leftW - INK.margin : leftW}
      touchdown={touchdown}
      track={track}
      flareFt={flareFt}
      ghost={ghost}
      earlier={earlier}
      glow={glowOf(show.kind)}
      sunset={sunset}
      breathe={show.kind === "butter"}
    />
  );
  const place = footnote?.replace(/^Ranking: /, ""); // the row names it
  const costs = costsOf(report, touchdown);
  const reading = (
    <View style={!wide && styles.margins}>
      {contest && extra}
      <Animated.View entering={FadeInDown.delay(STAR_DELAY_MS + MAX_STARS * STAR_STEP_MS).duration(260)} style={styles.coach}>
        <Text style={styles.headline}>{words.headline}</Text>
        <Text style={styles.tip}>{words.tip}</Text>
      </Animated.View>
      {awards}
      {!contest && extra}
      <View style={styles.points}>
        <Text style={styles.score}>
          {report.score}
          <Text style={styles.outOf}> of 100 points</Text>
        </Text>
        <TextLink
          strong
          text="subheadline"
          tint={INK.sky}
          title={all ? "Fewer figures" : "All figures"}
          onPress={() => setAll((d) => !d)}
        />
      </View>
      {all ? <ReportItems items={report.items} /> : costs.slice(0, COSTS_SHOWN).map((c, k) => <CostRow key={c.label} cost={c} first={k === 0} />)}
      {onRanking ? (
        <View style={styles.ranking}>
          {onFootnote && place ? (
            <TextLink strong text="subheadline" tint={INK.text} title={place} onPress={onFootnote} style={styles.rankingLine} />
          ) : (
            <Text style={[styles.rankingLine, styles.rankingText]}>{place}</Text>
          )}
          <TextLink text="subheadline" title="Ranking" icon="chevron-right" onPress={onRanking} />
        </View>
      ) : null}
    </View>
  );
  const few = actions.length <= 2;
  const foot = (
    <View style={!wide && styles.margins}>
      {replayTip && (
        <Text style={styles.replayTip}>
          Tap <Text style={styles.strong}>Replay</Text> to watch your landing from outside the aircraft.
        </Text>
      )}
      <View style={styles.buttons}>
        {actions.map((a) => (
          <PillButton
            key={a.label}
            small
            dark={!a.primary}
            icon={a.icon}
            title={a.label}
            onPress={a.onPress}
            style={[styles.button, few && !a.primary ? { width: REPLAY_W } : styles.wideButton]}
          />
        ))}
      </View>
    </View>
  );
  const close = <CloseButton size={TOP_BUTTON} onPress={onClose} />;
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.page} accessibilityViewIsModal>
      {show.flash && <EdgeFlash kind={show.flash} />}
      <Animated.View style={[styles.fill, pad, motion]}>
        {wide ? (
          <View style={[styles.columns, { width: across }]}>
            <ScrollView style={[styles.scroll, styles.whole, { width: leftW }]} bounces={false} showsVerticalScrollIndicator={false}>
              <View style={styles.leftTop}>
                <View style={styles.sideButtons}>
                  {close}
                  {share}
                </View>
                <View style={{ width: heroW }}>{hero}</View>
              </View>
              {picture}
            </ScrollView>
            <View style={styles.right}>
              <ScrollView style={styles.scroll} contentContainerStyle={styles.rightBody} bounces={false} showsVerticalScrollIndicator={false}>
                <Text style={[styles.kicker, styles.kickerWide, !sunset && styles.plainKicker]}>{kicker}</Text>
                {reading}
              </ScrollView>
              {foot}
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.bar, styles.margins]}>
              {close}
              <Text style={[styles.kicker, !sunset && styles.plainKicker]} numberOfLines={1} adjustsFontSizeToFit>
                {kicker}
              </Text>
              <View style={styles.shareRoom}>{share}</View>
            </View>
            <View style={[styles.column, { width: across }]}>
              <ScrollView style={roomy ? styles.scroll : styles.filling} contentContainerStyle={styles.body} bounces={false} showsVerticalScrollIndicator={false}>
                {hero}
                <View style={styles.pictureUp}>{picture}</View>
                {reading}
              </ScrollView>
              {foot}
            </View>
          </>
        )}
      </Animated.View>
      {show.glints > 0 && figure.w > 0 && <Glints count={show.glints} x={figure.x + figure.w / 2} y={figure.y + figure.h / 2} w={figure.w} h={figure.h} />}
      {show.confetti === "burst" && figure.w > 0 && (
        <Confetti width={width} height={height} count={FEEL.celebration.burst} burst={{ x: figure.x + figure.w / 2, y: figure.y + figure.h / 2 }} />
      )}
      {show.confetti === "rain" && <Confetti width={width} height={height} count={FEEL.celebration.rain} />}
    </Animated.View>
  );
}

// What a figure cost, in whole points: the costliest in white.
function CostRow({ cost, first }: { cost: Cost; first: boolean }) {
  const { VERDICT_TINT } = useLook();
  const styles = useStyles();
  return (
    <View style={styles.cost} accessible accessibilityLabel={`${cost.label}, ${cost.value}: ${cost.lost} ${cost.lost === 1 ? "point" : "points"} lost`}>
      <Dot color={VERDICT_TINT[cost.verdict]} />
      <Text style={[styles.costText, first && styles.costFirst]}>{cost.label}</Text>
      <Text style={[styles.costText, styles.costValue]} numberOfLines={1}>
        {cost.value}
      </Text>
      <Text style={[styles.costText, styles.costLost, first && styles.costFirst]}>−{cost.lost}</Text>
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  page: {
    ...StyleSheet.absoluteFill,
    backgroundColor: HOME.backdrop,
  },
  fill: {
    flex: 1,
    alignItems: "center",
  },
  margins: {
    paddingHorizontal: INK.margin,
  },
  bar: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  shareRoom: {
    width: TOP_BUTTON,
    height: TOP_BUTTON,
  },
  kicker: {
    flex: 1,
    textAlign: "center",
    color: HOME.sunlit,
    fontSize: 15,
    fontWeight: "600",
  },
  kickerWide: {
    flex: 0,
    textAlign: "left",
    marginBottom: SPACING.sm,
  },
  plainKicker: {
    color: HOME.text2,
  },
  column: {
    flex: 1,
    justifyContent: "center",
  },
  // Takes its content's height, no more than there is, the buttons after
  // it; on a phone upright it fills the page, the buttons at its foot.
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  filling: {
    flex: 1,
  },
  whole: {
    maxHeight: "100%",
  },
  body: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  // Its top is empty but for the path's first metres, at the left.
  pictureUp: {
    marginTop: -SPACING.sm,
  },
  columns: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  leftTop: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  sideButtons: {
    gap: SPACING.sm,
  },
  right: {
    flex: 1,
    marginLeft: SPACING.xl,
    maxHeight: "100%",
  },
  rightBody: {
    paddingBottom: SPACING.md,
  },
  word: {
    color: HOME.text,
    fontSize: 26,
    lineHeight: WORD_H,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  struck: {
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  figure: {
    flexShrink: 1,
  },
  hero: {
    color: HOME.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  heroUnit: {
    color: HOME.text2,
    fontWeight: "700",
    letterSpacing: 0,
  },
  starCol: {
    alignItems: "flex-end",
    paddingBottom: SPACING.sm,
  },
  // Level with the figure's foot.
  starsAlone: {
    paddingBottom: SPACING.lg,
  },
  starRow: {
    flexDirection: "row",
    marginRight: -2,
  },
  best: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 20,
  },
  bestInRow: {
    textAlign: "right",
  },
  coach: {
    marginTop: SPACING.xs,
    gap: SPACING.xs,
  },
  headline: {
    color: HOME.text,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: "700",
  },
  tip: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 21,
  },
  points: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
  },
  score: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  outOf: {
    color: HOME.text2,
    fontWeight: "500",
  },
  cost: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm + 2,
    minHeight: 30,
  },
  costText: {
    color: HOME.text2,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
  },
  costFirst: {
    color: HOME.text,
  },
  costValue: {
    flex: 1,
  },
  costLost: {
    fontWeight: "600",
  },
  ranking: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
    minHeight: 56,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  rankingLine: {
    flexShrink: 1,
    paddingVertical: SPACING.sm,
  },
  rankingText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 20,
  },
  replayTip: {
    color: INK.text,
    fontSize: 15,
    lineHeight: 20,
    paddingTop: SPACING.sm,
    textAlign: "center",
  },
  strong: {
    fontWeight: "700",
  },
  buttons: {
    flexDirection: "row",
    gap: SPACING.sm + 2,
    paddingTop: SPACING.md,
  },
  button: {
    paddingHorizontal: SPACING.sm,
  },
  wideButton: {
    flex: 1,
  },
}));
