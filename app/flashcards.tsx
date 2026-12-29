// The memory items as flashcards, a modal from Memory items (decided 8 Dec
// 2026, the user: review a procedure before or after flying its drill, the
// items in the right order). A deck of every
// memory item (data/memoryitems.ts): the front what is heard and seen and
// the callout, tapped over to the items; a swipe for the next. Learn shows
// the actions; Test hides each until it is tapped. A card with a drill
// offers it (Practice; one of them at random, the GPWS cautions' three), and
// every card its actions in the 3D cockpit (components/memoryflow).
// `card` opens the deck at that card.
import React, { useCallback, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import Deck from "@/components/flashcards/Deck";
import CardSurface from "@/components/flashcards/CardSurface";
import FlipCard from "@/components/flashcards/FlipCard";
import { CARD } from "@/components/flashcards/look";
import { MemoryCardBack, MemoryCardFront } from "@/components/flashcards/MemoryCardFaces";
import PageHead from "@/components/PageHead";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { Segmented } from "@/components/tester/Segmented";
import { PillButton, RoundButton } from "@/components/ui/Ink";
import { useHydrated } from "@/components/ui/useHydrated";
import { cardDrills, MEMORY_CARDS } from "@/data/memoryitems";

const tap = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
};

export default function FlashcardsScreen() {
  const { INK } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated();
  const { card: startId } = useLocalSearchParams<{ card?: string }>();
  const first = Math.max(
    0,
    MEMORY_CARDS.findIndex((c) => c.id === startId)
  );
  const [index, setIndex] = useState(first);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [test, setTest] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });

  const card = MEMORY_CARDS[index];
  const drills = cardDrills(card);

  const go = useCallback((i: number) => {
    const t = Math.max(0, Math.min(MEMORY_CARDS.length - 1, i));
    setIndex((was) => {
      if (was !== t) tap();
      return t;
    });
  }, []);
  const flip = useCallback((i: number) => {
    tap();
    setFlipped((f) => ({ ...f, [i]: !f[i] }));
  }, []);

  // The card's size: the room the page leaves, the stack's drop under it.
  const size = useMemo(() => {
    const w = Math.min(CARD.maxWidth, area.w - 2 * SPACING.xl);
    const h = Math.min(CARD.maxHeight, area.h - 3 * CARD.stackDropY - SPACING.md);
    return { w: Math.max(0, w), h: Math.max(0, h) };
  }, [area]);

  const onArea = (e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const close = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  // An iOS modal sheet starts below the status bar (as InkScreen).
  const top = Platform.OS === "ios" ? SPACING.sm : insets.top + SPACING.sm;

  return (
    <View style={[styles.page, { paddingTop: top }]}>
      <PageHead title="A320 memory items flashcards" />
      {/* The bar: where in the deck, Learn or Test, and the way out. */}
      <View style={styles.bar}>
        <View style={styles.barTitle}>
          <Text style={styles.title} accessibilityRole="header">Flashcards</Text>
          <Text style={styles.count}>
            {index + 1} of {MEMORY_CARDS.length}
          </Text>
        </View>
        <Segmented
          compact
          label="Learn or Test"
          options={["Learn", "Test"]}
          value={test ? "Test" : "Learn"}
          onChange={(m) => {
            tap();
            setTest(m === "Test");
          }}
        />
        <View style={styles.round}>{hydrated && <RoundButton glass icon="close" label="Close" size={44} onPress={close} />}</View>
      </View>

      <View style={styles.area} onLayout={onArea}>
        {hydrated && size.w > 0 && size.h > 0 && (
          <Deck
            count={MEMORY_CARDS.length}
            index={index}
            onIndex={go}
            width={size.w}
            height={size.h}
            renderCard={(i, top) => {
              // Only adjacent cards can be pulled into view. The rest
              // need the alternating surfaces, not every procedure step.
              if (Math.abs(index - i) > 1) return <CardSurface style={styles.action} />;
              const c = MEMORY_CARDS[i];
              return (
                <FlipCard
                  flipped={!!flipped[i]}
                  front={<MemoryCardFront card={c} onFlip={() => flip(i)} />}
                  back={(top || flipped[i]) && <MemoryCardBack card={c} onFlip={() => flip(i)} test={test} />}
                />
              );
            }}
          />
        )}
      </View>

      {/* Where in the deck: a dot a card, the current one long. */}
      <View style={styles.dots}>
        {MEMORY_CARDS.map((c, i) => (
          <Pressable key={c.id} onPress={() => go(i)} style={styles.dotTarget} accessibilityRole="button"
            accessibilityState={{ selected: i === index }} accessibilityLabel={`${i + 1} of ${MEMORY_CARDS.length}. ${c.title}`}>
            <View style={[styles.dot, i === index && styles.dotOn]} />
          </Pressable>
        ))}
      </View>

      <View style={[styles.foot, { paddingBottom: insets.bottom + SPACING.md }]}>
        {hydrated && <RoundButton icon="chevron-left" label="Previous card" size={INK.pillHeight} iconSize={24} disabled={index === 0} onPress={() => go(index - 1)} />}
        {/* Its actions one by one in the 3D cockpit (28 Dec 2026, the user). */}
        {hydrated && <RoundButton icon="view-in-ar" label={`${card.title} in the 3D cockpit`} size={INK.pillHeight} iconSize={24} onPress={() => router.push({ pathname: "/memoryflow", params: { card: card.id } })} />}
        {drills.length > 0 ? (
          <PillButton
            title="Fly it"
            onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "drill", failure: drills[Math.floor(Math.random() * drills.length)] } })}
            style={styles.action}
            accessibilityLabel={`Fly it, ${card.title}`}
          />
        ) : (
          <PillButton
            dark
            title={flipped[index] ? "Front" : "Items"}
            onPress={() => flip(index)}
            style={styles.action}
            accessibilityLabel="Turn the card over"
          />
        )}
        {hydrated && <RoundButton icon="chevron-right" label="Next card" size={INK.pillHeight} iconSize={24} disabled={index === MEMORY_CARDS.length - 1} onPress={() => go(index + 1)} />}
      </View>
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: INK.bg,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  round: {
    width: 44,
    height: 44,
  },
  barTitle: {
    flex: 1,
  },
  title: {
    color: INK.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  count: {
    color: INK.text2,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  area: {
    flex: 1,
    justifyContent: "center",
    paddingTop: SPACING.lg,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  dotTarget: {
    width: 26,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: INK.dot,
  },
  dotOn: {
    width: 22,
    backgroundColor: INK.sky,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    width: "100%",
    maxWidth: CARD.maxWidth + 2 * SPACING.xl,
    alignSelf: "center",
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xs,
  },
  action: {
    flex: 1,
  },
}));
