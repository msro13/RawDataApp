// A memory-item debrief as flashcards (decided 8 Dec 2026, the user), over
// the cockpit after a drill and in the Logbook: the summary first (grade,
// score, the best, a dot an item), then a card an item (what the QRH asks,
// what was done, how it went, its page), then the procedure in its order.
// A swipe or the arrows go through them; the actions stay at the foot.
import React, { useCallback, useMemo, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import { useReduceTransparency } from "@/components/ios/Glass";
import { alpha, HOME, SPACING } from "@/components/flightgame/theme";
import type { ReportAction } from "@/components/flightgame/landing/LandingOverlay";

import CardSurface from "./CardSurface";
import Deck from "./Deck";
import { debriefCards, scoreTone, type DebriefCard, type DebriefItemCard, type DebriefReport, type DebriefSummaryCard } from "./debriefCards";
import { CARD, glow, VERDICT_ICON, VERDICT_TINT } from "./look";
import { MemoryCardBack } from "./MemoryCardFaces";

const tap = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
};

export default function DebriefDeck({
  report,
  kicker,
  best = null,
  newBest = false,
  subtitle,
  actions,
  modal = false,
  onClose,
}: {
  report: DebriefReport;
  kicker?: string;
  best?: number | null;
  newBest?: boolean;
  subtitle?: string; // the Logbook's date in place of the best
  actions: ReportAction[];
  // Over a page with a tab bar (the Logbook): a modal of its own, over it
  // all, inside the safe area. In the game, an overlay of the cockpit.
  modal?: boolean;
  onClose?: () => void; // the modal's back gesture or button (Android)
}) {
  const insets = useSafeAreaInsets();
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

  const deck = (
    <Animated.View entering={FadeIn.duration(260)} style={styles.overlay} accessibilityViewIsModal>
      {solid || Platform.OS === "android" ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: HOME.scrim }]} />
      ) : (
        <>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.wash]} />
        </>
      )}
      <View style={[styles.column, modal && { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.md }]}>
        <View style={styles.head}>
          <Text style={styles.kicker} numberOfLines={1}>
            {(kicker ?? `${report.title} · memory items`).toUpperCase()}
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
                  return <SummaryFace c={c} best={best} newBest={newBest} subtitle={subtitle} onNext={() => go(1)} count={items.length} />;
                if (c.kind === "item") return <ItemFace c={c} of={items.length} />;
                return <MemoryCardBack card={c.card} heading="The procedure, in order" />;
              }}
            />
          )}
        </View>
        <View style={styles.foot}>
          <Pressable
            onPress={() => go(index - 1)}
            disabled={index === 0}
            accessibilityRole="button"
            accessibilityLabel="Previous card"
            style={({ pressed }) => [styles.arrow, index === 0 && styles.disabled, pressed && styles.pressed]}
          >
            <MaterialIcons name="chevron-left" size={26} color={HOME.text} />
          </Pressable>
          {actions.map((a) => (
            <Pressable
              key={a.label}
              onPress={a.onPress}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, a.primary ? styles.primary : styles.secondary, pressed && styles.pressed]}
            >
              <Text style={[styles.buttonText, a.primary && styles.buttonTextPrimary]} numberOfLines={1} adjustsFontSizeToFit>
                {a.label}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => go(index + 1)}
            disabled={index === cards.length - 1}
            accessibilityRole="button"
            accessibilityLabel="Next card"
            style={({ pressed }) => [styles.arrow, index === cards.length - 1 && styles.disabled, pressed && styles.pressed]}
          >
            <MaterialIcons name="chevron-right" size={26} color={HOME.text} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
  if (!modal) return deck;
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {deck}
    </Modal>
  );
}

const stripColour = (c: DebriefCard) =>
  c.kind === "item" ? VERDICT_TINT[c.verdict] : c.kind === "summary" ? HOME.text : HOME.accent;
const stripLabel = (c: DebriefCard) =>
  c.kind === "item" ? `${c.n}. ${c.item}: ${c.headline}` : c.kind === "summary" ? "Summary" : "The procedure";

function SummaryFace({
  c,
  best,
  newBest,
  subtitle,
  count,
  onNext,
}: {
  c: DebriefSummaryCard;
  best: number | null;
  newBest: boolean;
  subtitle?: string;
  count: number;
  onNext: () => void;
}) {
  const tint = VERDICT_TINT[scoreTone(c.score, c.crashed)];
  return (
    <CardSurface tint={tint} style={styles.fill}>
      <View style={styles.summary}>
        <Text style={styles.cardKicker}>{c.crashed ? "CRASHED" : "YOUR DEBRIEF"}</Text>
        <Text style={[styles.grade, { color: tint }]}>{c.grade}</Text>
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{c.score}</Text>
          <Text style={styles.outOf}>/ 100</Text>
        </View>
        {/* The score as a bar of light. */}
        <View style={styles.track}>
          <View style={[styles.fillBar, { width: `${Math.max(2, c.score)}%`, backgroundColor: tint, boxShadow: glow(tint) }]} />
        </View>
        <Text style={styles.best}>
          {subtitle ?? (newBest ? "New best!" : best !== null ? `Best ${best}` : "First time flown")}
        </Text>
        <View style={styles.tally}>
          <Tally n={c.tally.good} label="good" tint={VERDICT_TINT.good} />
          <Tally n={c.tally.fair} label="late or fair" tint={VERDICT_TINT.fair} />
          <Tally n={c.tally.poor} label="missed" tint={VERDICT_TINT.poor} />
        </View>
        <Pressable onPress={onNext} style={({ pressed }) => [styles.next, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={styles.nextText}>Go through the {count} items</Text>
          <MaterialIcons name="arrow-forward" size={18} color={HOME.text} />
        </Pressable>
        <Text style={styles.swipe}>or swipe the card</Text>
      </View>
    </CardSurface>
  );
}

function Tally({ n, label, tint }: { n: number; label: string; tint: string }) {
  return (
    <View style={[styles.tallyChip, { backgroundColor: alpha(tint, 0.14), borderColor: alpha(tint, 0.4) }]}>
      <Text style={[styles.tallyN, { color: tint }]}>{n}</Text>
      <Text style={styles.tallyLabel}>{label}</Text>
    </View>
  );
}

function ItemFace({ c, of }: { c: DebriefItemCard; of: number }) {
  const tint = VERDICT_TINT[c.verdict];
  return (
    <CardSurface tint={tint} style={styles.fill}>
      <View style={styles.itemCard}>
        <View style={styles.itemTop}>
          <Text style={styles.cardKicker}>
            ITEM {c.n} OF {of}
          </Text>
          <View style={[styles.pill, { backgroundColor: alpha(tint, 0.18), borderColor: alpha(tint, 0.5) }]}>
            <MaterialIcons name={VERDICT_ICON[c.verdict]} size={15} color={tint} />
            <Text style={[styles.pillText, { color: tint }]}>{c.headline}</Text>
          </View>
        </View>

        <Text style={styles.section}>{c.callout ? "THE CALLOUT" : c.action ? "THE QRH ASKS" : "THE FIGURE"}</Text>
        <Text style={styles.itemName} adjustsFontSizeToFit numberOfLines={3}>
          {c.callout ? `“${c.action}”` : c.item}
        </Text>
        {!c.callout && c.action ? <Text style={[styles.itemAction, { color: HOME.accent }]}>{c.action}</Text> : null}

        <View style={styles.divider} />

        <Text style={styles.section}>YOU</Text>
        <View style={styles.youRow}>
          <View style={[styles.youDot, { backgroundColor: tint, boxShadow: glow(tint) }]} />
          <Text style={styles.youValue} adjustsFontSizeToFit numberOfLines={2}>
            {c.value}
          </Text>
        </View>
        {c.lost > 0 ? <Text style={styles.lost}>−{c.lost} points</Text> : null}

        {c.ref ? (
          <View style={styles.refRow}>
            <MaterialIcons name="menu-book" size={14} color={HOME.text3} />
            <Text style={styles.ref}>{c.ref}</Text>
          </View>
        ) : null}
      </View>
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
  },
  wash: {
    backgroundColor: "rgba(4, 18, 26, 0.45)",
  },
  column: {
    flex: 1,
    width: "100%",
    maxWidth: 520,
    paddingVertical: SPACING.lg,
  },
  fill: {
    flex: 1,
  },
  head: {
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  kicker: {
    color: HOME.text2,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.3,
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
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  disabled: {
    opacity: 0.35,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  secondary: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  primary: {
    backgroundColor: HOME.accent,
    boxShadow: `0px 6px 20px ${alpha(HOME.accent, 0.45)}`,
  },
  pressed: {
    opacity: 0.7,
  },
  buttonText: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "600",
  },
  buttonTextPrimary: {
    color: HOME.onAccent,
    fontWeight: "700",
  },
  summary: {
    flex: 1,
    padding: SPACING.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  cardKicker: {
    color: HOME.text2,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  grade: {
    fontSize: 44,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: SPACING.sm,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  score: {
    color: HOME.text,
    fontSize: 64,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    letterSpacing: -1,
  },
  outOf: {
    color: HOME.text2,
    fontSize: 20,
    fontWeight: "600",
  },
  track: {
    alignSelf: "stretch",
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    marginTop: SPACING.md,
  },
  fillBar: {
    height: 8,
    borderRadius: 4,
  },
  best: {
    color: HOME.text2,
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
    alignItems: "baseline",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tallyN: {
    fontSize: 17,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  tallyLabel: {
    color: HOME.text,
    fontSize: 13,
  },
  next: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  nextText: {
    color: HOME.text,
    fontSize: 15,
    fontWeight: "600",
  },
  swipe: {
    color: HOME.text3,
    fontSize: 12,
    marginTop: 6,
  },
  itemCard: {
    flex: 1,
    padding: SPACING.xl,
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
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "700",
  },
  section: {
    color: HOME.text3,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  itemName: {
    color: HOME.text,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800",
    marginTop: 6,
  },
  itemAction: {
    fontSize: 20,
    fontWeight: "800",
    marginTop: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: HOME.edge,
    marginVertical: SPACING.xl,
  },
  youRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  youDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  youValue: {
    flex: 1,
    color: HOME.text,
    fontSize: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  lost: {
    color: HOME.red,
    fontSize: 14,
    fontWeight: "600",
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
    color: HOME.text3,
    fontSize: 12,
    flexShrink: 1,
  },
});
