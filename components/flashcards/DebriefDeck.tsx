// A memory-item debrief as flashcards (decided 8 Dec 2026, the user), over
// the cockpit after a drill and in the Logbook: the summary first (grade,
// score, the best, a dot an item), then a card an item (what the QRH asks,
// what was done, how it went, its page), then the procedure in its order.
// A swipe or the arrows go through them; the actions stay at the foot.
import React, { useCallback, useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets, type EdgeInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import { useReduceTransparency } from "@/components/ios/Glass";
import ReplayBubble from "@/components/flightgame/replay/ReplayBubble";
import { HOME, INK, SPACING } from "@/components/flightgame/theme";
import type { ReportAction } from "@/components/flightgame/landing/LandingOverlay";
import { Dot, PillButton, RoundButton } from "@/components/ui/Ink";

import CardSurface from "./CardSurface";
import Deck from "./Deck";
import { AlwaysDark } from "@/components/ui/scheme";

import { faceStyles, useFace } from "./face";
import { debriefCards, scoreTone, type DebriefCard, type DebriefItemCard, type DebriefReport, type DebriefSummaryCard } from "./debriefCards";
import { CARD, VERDICT_ICON, VERDICT_TINT } from "./look";
import { MemoryCardBack } from "./MemoryCardFaces";

const tap = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
};

// A phone's landscape: the summary on fewer lines, without its button, and an
// item's card with what was done beside what the QRH asks, not under it.
const COMPACT_H = 340;
// What was done in a sentence ("in 24 s, 1,310 m from the touchdown, …"), not
// a figure: smaller, on as many lines as it takes, never cut.
const LONG_VALUE = 24;

export default function DebriefDeck({
  report,
  kicker,
  best = null,
  newBest = false,
  subtitle,
  actions,
  onReplay,
  modal = false,
  onClose,
  insets: given,
}: {
  report: DebriefReport;
  kicker?: string;
  best?: number | null;
  newBest?: boolean;
  subtitle?: string; // the Logbook's date in place of the best
  actions: ReportAction[];
  onReplay?: () => void; // a drill that ended on the runway: its landing, seen from outside
  // Over a page with a tab bar (the Logbook): a modal of its own, over it
  // all. In the game, an overlay of the cockpit, which runs from edge to
  // edge. Both inside the safe area (28 Dec 2026, the user: the title was
  // under an iPhone 15 Pro's Dynamic Island after a drill).
  modal?: boolean;
  onClose?: () => void; // the modal's back gesture or button (Android)
  insets?: EdgeInsets; // the game's, which a web address can preview
}) {
  const measured = useSafeAreaInsets();
  const insets = given ?? measured;
  const short = useWindowDimensions().height < 500; // a phone's landscape
  const cards = useMemo(() => debriefCards(report), [report]);
  const [index, setIndex] = useState(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const solid = useReduceTransparency();
  const go = useCallback(
    (i: number) => {
      const t = Math.max(0, Math.min(cards.length - 1, i));
      setIndex((was) => {
        if (was !== t) tap();
        return t;
      });
    },
    [cards.length]
  );
  const w = Math.max(0, Math.min(CARD.maxWidth - 20, area.w - 2 * SPACING.lg));
  const h = Math.max(0, Math.min(560, area.h - 3 * CARD.stackDropY));
  const onArea = (e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const items = cards.filter((c): c is DebriefItemCard => c.kind === "item");

  // Over the cockpit, or the page dimmed: dark on any device.
  const deck = (
    <AlwaysDark>
    <Animated.View entering={FadeIn.duration(260)} style={styles.overlay} accessibilityViewIsModal>
      {solid || Platform.OS === "android" ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: HOME.scrim }]} />
      ) : (
        <>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.wash]} />
        </>
      )}
      <View style={[styles.column, { paddingTop: Math.max(SPACING.lg, insets.top + SPACING.sm), paddingBottom: Math.max(SPACING.lg, insets.bottom) }]}>
        <View style={styles.head}>
          <Text style={styles.kicker} numberOfLines={1}>
            {kicker ?? `${report.title} · memory items`}
          </Text>
          {/* A dot a card, each item's in its verdict's colour: tapped, that card. */}
          <View style={styles.strip}>
            {cards.map((c, i) => (
              <Pressable key={i} onPress={() => go(i)} hitSlop={4} accessibilityRole="button" accessibilityLabel={stripLabel(c)}>
                <View
                  style={[
                    styles.stripDot,
                    { backgroundColor: stripColour(c) },
                    i === index && styles.stripDotOn,
                  ]}
                />
              </Pressable>
            ))}
          </View>
          {onReplay && <ReplayBubble onPress={onReplay} style={short && styles.replayShort} />}
        </View>
        <View style={styles.area} onLayout={onArea}>
          {w > 0 && h > 0 && (
            <Deck
              count={cards.length}
              index={index}
              onIndex={go}
              width={w}
              height={h}
              renderCard={(i) => {
                const c = cards[i];
                if (c.kind === "summary")
                  return <SummaryFace c={c} best={best} newBest={newBest} subtitle={subtitle} onNext={() => go(1)} count={items.length} compact={h < COMPACT_H} />;
                if (c.kind === "item") return <ItemFace c={c} of={items.length} compact={h < COMPACT_H} />;
                return <MemoryCardBack card={c.card} heading="The procedure, in order" />;
              }}
            />
          )}
        </View>
        <View style={styles.foot}>
          <RoundButton icon="chevron-left" label="Previous card" size={INK.pillHeightSmall} iconSize={20} disabled={index === 0} onPress={() => go(index - 1)} />
          {actions.map((a) => (
            <PillButton key={a.label} small dark={!a.primary} title={a.label} onPress={a.onPress} style={styles.button} />
          ))}
          <RoundButton icon="chevron-right" label="Next card" size={INK.pillHeightSmall} iconSize={20} disabled={index === cards.length - 1} onPress={() => go(index + 1)} />
        </View>
      </View>
    </Animated.View>
    </AlwaysDark>
  );
  if (!modal) return deck;
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {deck}
    </Modal>
  );
}

const stripColour = (c: DebriefCard) =>
  c.kind === "item" ? VERDICT_TINT[c.verdict] : HOME.text;
const stripLabel = (c: DebriefCard) =>
  c.kind === "item" ? `${c.n}. ${c.item}: ${c.headline}` : c.kind === "summary" ? "Summary" : "The procedure";

function SummaryFace({
  c,
  best,
  newBest,
  subtitle,
  count,
  compact,
  onNext,
}: {
  c: DebriefSummaryCard;
  best: number | null;
  newBest: boolean;
  subtitle?: string;
  count: number;
  compact: boolean;
  onNext: () => void;
}) {
  const face = useFace();
  const styles = stylesOf(face);
  const tint = face.verdict[scoreTone(c.score, c.crashed)];
  return (
    <CardSurface style={styles.fill}>
      <View style={[styles.summary, compact && styles.summaryCompact]}>
        {!compact && <Text style={styles.cardKicker}>{c.crashed ? "Crashed" : "Your debrief"}</Text>}
        <View style={[styles.headline, compact && styles.headlineCompact]}>
          <View style={[styles.gradeRow, compact && styles.gradeRowCompact]}>
            <Dot color={tint} size={14} />
            <Text style={styles.grade}>{c.grade}</Text>
          </View>
          <View style={styles.scoreRow}>
            <Text style={[styles.score, compact && styles.scoreCompact]}>{c.score}</Text>
            <Text style={styles.outOf}>/ 100</Text>
          </View>
        </View>
        {/* The score as a bar, in its verdict's colour. */}
        <View style={styles.track}>
          <View style={[styles.fillBar, { width: `${Math.max(2, c.score)}%`, backgroundColor: tint}]} />
        </View>
        <Text style={styles.best}>
          {subtitle ?? (newBest ? "New best!" : best !== null ? `Best ${best}` : "First time flown")}
        </Text>
        <View style={[styles.tally, compact && styles.tallyCompact]}>
          <Tally n={c.tally.good} label="good" tint={face.verdict.good} />
          <Tally n={c.tally.fair} label="late or fair" tint={face.verdict.fair} />
          <Tally n={c.tally.poor} label="missed" tint={face.verdict.poor} />
        </View>
        {!compact && (
          <>
            <PillButton small dark title={`Go through the ${count} items`} onPress={onNext} style={styles.next} />
            <Text style={styles.swipe}>or swipe the card</Text>
          </>
        )}
      </View>
    </CardSurface>
  );
}

function Tally({ n, label, tint }: { n: number; label: string; tint: string }) {
  const styles = stylesOf(useFace());
  return (
    <View style={styles.tallyChip}>
      <Dot color={tint} size={8} />
      <Text style={styles.tallyN}>{n}</Text>
      <Text style={styles.tallyLabel}>{label}</Text>
    </View>
  );
}

function ItemFace({ c, of, compact }: { c: DebriefItemCard; of: number; compact: boolean }) {
  const face = useFace();
  const styles = stylesOf(face);
  const tint = face.verdict[c.verdict];
  const long = c.value.length > LONG_VALUE;
  return (
    <CardSurface style={styles.fill}>
      {/* Scrolled only where it does not fit (large text on a short card). */}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.itemCard, compact && styles.itemCardCompact]}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.itemTop, compact && styles.itemTopCompact]}>
          <Text style={styles.cardKicker}>
            Item {c.n} of {of}
          </Text>
          <View style={styles.pill}>
            <MaterialIcons name={VERDICT_ICON[c.verdict]} size={15} color={tint} />
            <Text style={styles.pillText}>{c.headline}</Text>
          </View>
        </View>

        <View style={compact && styles.sideBySide}>
          <View style={compact && styles.asked}>
            <Text style={styles.section}>{c.callout ? "The callout" : c.action ? "The QRH asks" : "The figure"}</Text>
            <Text style={[styles.itemName, compact && styles.itemNameCompact]} adjustsFontSizeToFit numberOfLines={3}>
              {c.callout ? `“${c.action}”` : c.item}
            </Text>
            {!c.callout && c.action ? <Text style={[styles.itemAction, compact && styles.itemActionCompact]}>{c.action}</Text> : null}
          </View>

          <View style={compact ? styles.dividerCompact : styles.divider} />

          <View style={compact && (long ? styles.asked : styles.done)}>
            <Text style={styles.section}>You</Text>
            <View style={styles.youRow}>
              <Dot color={tint} size={12} />
              <Text style={[styles.youValue, compact && styles.youValueCompact, long && (compact ? styles.youValueLongCompact : styles.youValueLong)]}>
                {c.value}
              </Text>
            </View>
            {c.lost > 0 ? <Text style={styles.lost}>−{c.lost} points</Text> : null}
          </View>
        </View>

        {c.ref ? (
          <View style={[styles.refRow, compact && styles.refRowCompact]}>
            <MaterialIcons name="menu-book" size={14} color={face.text3} />
            <Text style={styles.ref}>{c.ref}</Text>
          </View>
        ) : null}
      </ScrollView>
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
  },
  wash: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  column: {
    flex: 1,
    width: "100%",
    maxWidth: 520,
  },
  head: {
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  replayShort: {
    position: "absolute",
    top: 0,
    right: SPACING.lg,
  },
  kicker: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  strip: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 5,
  },
  stripDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.55,
  },
  stripDotOn: {
    width: 20,
    opacity: 1,
  },
  area: {
    flex: 1,
    justifyContent: "center",
    paddingTop: SPACING.md,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  button: {
    flex: 1,
    paddingHorizontal: SPACING.sm,
  },
});

// The cards' own, by their face.
const stylesOf = faceStyles((face) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  summary: {
    flex: 1,
    padding: SPACING.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  cardKicker: {
    color: face.text2,
    fontSize: 15,
    fontWeight: "600",
  },
  grade: {
    color: face.text,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  gradeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: SPACING.sm,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  score: {
    color: face.text,
    fontSize: 72,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    letterSpacing: -2,
  },
  outOf: {
    color: face.text2,
    fontSize: 20,
    fontWeight: "600",
  },
  track: {
    alignSelf: "stretch",
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: face.track,
    marginTop: SPACING.md,
  },
  fillBar: {
    height: 6,
    borderRadius: 3,
  },
  best: {
    color: face.text2,
    fontSize: 15,
    marginTop: SPACING.md,
    textAlign: "center",
  },
  tally: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  tallyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    backgroundColor: face.field,
  },
  tallyN: {
    color: face.text,
    fontSize: 16,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  tallyLabel: {
    color: face.text2,
    fontSize: 14,
  },
  next: {
    marginTop: SPACING.xl,
    paddingHorizontal: SPACING.xl,
  },
  swipe: {
    color: face.text3,
    fontSize: 13,
    marginTop: SPACING.sm,
  },
  itemCard: {
    flexGrow: 1,
    padding: SPACING.xl,
  },
  itemCardCompact: {
    padding: SPACING.lg,
  },
  itemTopCompact: {
    marginBottom: SPACING.sm,
  },
  sideBySide: {
    flexDirection: "row",
  },
  // Three parts to two; a sentence of what was done takes as much.
  asked: {
    flex: 3,
  },
  done: {
    flex: 2,
  },
  itemNameCompact: {
    fontSize: 21,
    lineHeight: 25,
    letterSpacing: -0.3,
    marginTop: 4,
  },
  itemActionCompact: {
    fontSize: 16,
    marginTop: 4,
  },
  dividerCompact: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: face.edge,
    marginHorizontal: SPACING.lg,
  },
  youValueCompact: {
    fontSize: 20,
  },
  youValueLong: {
    fontSize: 20,
    lineHeight: 26,
  },
  youValueLongCompact: {
    fontSize: 15,
    lineHeight: 19,
  },
  refRowCompact: {
    paddingTop: SPACING.sm,
  },
  itemTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.xl,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    backgroundColor: face.field,
  },
  pillText: {
    color: face.text,
    fontSize: 15,
    fontWeight: "600",
  },
  section: {
    color: face.text2,
    fontSize: 15,
    fontWeight: "600",
  },
  itemName: {
    color: face.text,
    fontSize: 30,
    lineHeight: 35,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: 6,
  },
  itemAction: {
    color: face.text,
    fontSize: 20,
    fontWeight: "600",
    marginTop: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: face.edge,
    marginVertical: SPACING.xl,
  },
  youRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  youValue: {
    flex: 1,
    color: face.text,
    fontSize: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  lost: {
    color: face.text2,
    fontSize: 15,
    marginTop: 6,
    marginLeft: 22,
  },
  refRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: "auto",
  },
  ref: {
    color: face.text3,
    fontSize: 13,
    flexShrink: 1,
  },
  summaryCompact: {
    padding: SPACING.lg,
  },
  headlineCompact: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xl,
  },
  gradeRowCompact: {
    marginTop: 0,
  },
  scoreCompact: {
    fontSize: 44,
    letterSpacing: -1,
  },
  tallyCompact: {
    marginTop: SPACING.lg,
  },
  headline: {
    alignItems: "center",
  },
}));
