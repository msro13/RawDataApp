// The memory items as flashcards, a modal from Memory items (decided 8 Dec
// 2026, the user: review a procedure before or after flying its drill, the
// items in the right order, in the app's glass look). A deck of every
// memory item (data/memoryitems.ts): the front what is heard and seen and
// the callout, tapped over to the items; a swipe for the next. Learn shows
// the actions; Test hides each until it is tapped. A card with a drill
// offers it (Practice; one of them at random, the GPWS cautions' three). `card` opens the deck at that card.
import React, { useCallback, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import Deck from "@/components/flashcards/Deck";
import FlipCard from "@/components/flashcards/FlipCard";
import { CARD, pageBackdrop, TONE } from "@/components/flashcards/look";
import { MemoryCardBack, MemoryCardFront } from "@/components/flashcards/MemoryCardFaces";
import { Glass, GlassButton } from "@/components/ios/Glass";
import PageHead from "@/components/PageHead";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { useHydrated } from "@/components/ui/useHydrated";
import { cardDrills, MEMORY_CARDS } from "@/data/memoryitems";

const tap = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
};

export default function FlashcardsScreen() {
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
  const tint = TONE[card.tone].tint;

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

  return (
    <View style={[styles.page, { experimental_backgroundImage: pageBackdrop(tint), paddingTop: insets.top + SPACING.sm }]}>
      <PageHead title="Memory items flashcards" />
      {/* The bar: close, where in the deck, Learn or Test. */}
      <View style={styles.bar}>
        <GlassButton onPress={close} radius={20} style={styles.round} accessibilityLabel="Close" hitSlop={6}>
          {hydrated && <MaterialIcons name="close" size={22} color={HOME.text} />}
        </GlassButton>
        <View style={styles.barTitle}>
          <Text style={styles.title}>Memory items</Text>
          <Text style={styles.count}>
            {index + 1} of {MEMORY_CARDS.length}
          </Text>
        </View>
        <Glass radius={20} style={styles.segment}>
          {(["Learn", "Test"] as const).map((m) => {
            const on = (m === "Test") === test;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  tap();
                  setTest(m === "Test");
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.segmentItem, on && styles.segmentOn]}
              >
                <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{m}</Text>
              </Pressable>
            );
          })}
        </Glass>
      </View>

      <View style={styles.area} onLayout={onArea}>
        {hydrated && size.w > 0 && size.h > 0 && (
          <Deck
            count={MEMORY_CARDS.length}
            index={index}
            onIndex={go}
            width={size.w}
            height={size.h}
            renderCard={(i) => {
              const c = MEMORY_CARDS[i];
              return (
                <FlipCard
                  flipped={!!flipped[i]}
                  front={<MemoryCardFront card={c} onFlip={() => flip(i)} />}
                  back={<MemoryCardBack card={c} onFlip={() => flip(i)} test={test} />}
                />
              );
            }}
          />
        )}
      </View>

      {/* Where in the deck: a dot a card, the current one long. */}
      <View style={styles.dots}>
        {MEMORY_CARDS.map((c, i) => (
          <Pressable key={c.id} onPress={() => go(i)} hitSlop={5} accessibilityRole="button" accessibilityLabel={c.title}>
            <View
              style={[
                styles.dot,
                i === index && [styles.dotOn, { backgroundColor: TONE[c.tone].tint }],
              ]}
            />
          </Pressable>
        ))}
      </View>

      <View style={[styles.foot, { paddingBottom: insets.bottom + SPACING.md }]}>
        <GlassButton onPress={() => go(index - 1)} disabled={index === 0} radius={26} style={styles.roundBig} accessibilityLabel="Previous card">
          {hydrated && <MaterialIcons name="chevron-left" size={28} color={HOME.text} />}
        </GlassButton>
        {drills.length > 0 ? (
          <GlassButton
            onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "drill", failure: drills[Math.floor(Math.random() * drills.length)] } })}
            radius={26}
            tint={tint}
            style={styles.practice}
            accessibilityLabel={`Practice ${card.title} in the simulator`}
          >
            {hydrated && <MaterialIcons name="play-arrow" size={22} color={HOME.onAccent} />}
            <Text style={styles.practiceText}>Practice</Text>
          </GlassButton>
        ) : (
          <GlassButton onPress={() => flip(index)} radius={26} style={styles.practice} accessibilityLabel="Turn the card over">
            {hydrated && <MaterialIcons name="flip" size={20} color={HOME.text} />}
            <Text style={[styles.practiceText, styles.flipText]}>{flipped[index] ? "Front" : "Items"}</Text>
          </GlassButton>
        )}
        <GlassButton
          onPress={() => go(index + 1)}
          disabled={index === MEMORY_CARDS.length - 1}
          radius={26}
          style={styles.roundBig}
          accessibilityLabel="Next card"
        >
          {hydrated && <MaterialIcons name="chevron-right" size={28} color={HOME.text} />}
        </GlassButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: HOME.backdrop,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  round: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  barTitle: {
    flex: 1,
  },
  title: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "700",
  },
  count: {
    color: HOME.text2,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  segment: {
    flexDirection: "row",
    padding: 3,
  },
  segmentItem: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
  },
  segmentOn: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  segmentText: {
    color: HOME.text2,
    fontSize: 14,
    fontWeight: "600",
  },
  segmentTextOn: {
    color: HOME.text,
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
    gap: 6,
    paddingTop: SPACING.sm,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.28)",
  },
  dotOn: {
    width: 22,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.lg,
    paddingTop: SPACING.md,
  },
  roundBig: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  practice: {
    height: 52,
    minWidth: 150,
    paddingHorizontal: SPACING.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  practiceText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "700",
  },
  flipText: {
    color: HOME.text,
  },
});
