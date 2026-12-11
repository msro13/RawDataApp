// The memory items as flashcards, a modal from Memory items (decided 8 Dec
// 2026, the user: review a procedure before or after flying its drill, the
// items in the right order). A deck of every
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
import { CARD } from "@/components/flashcards/look";
import { MemoryCardBack, MemoryCardFront } from "@/components/flashcards/MemoryCardFaces";
import PageHead from "@/components/PageHead";
import { INK, SPACING } from "@/components/flightgame/theme";
import { PillButton, RoundButton } from "@/components/ui/Ink";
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
      <PageHead title="Memory items flashcards" />
      {/* The bar: close, where in the deck, Learn or Test. */}
      <View style={styles.bar}>
        <View style={styles.round}>{hydrated && <RoundButton icon="close" label="Close" onPress={close} />}</View>
        <View style={styles.barTitle}>
          <Text style={styles.title}>Memory items</Text>
          <Text style={styles.count}>
            {index + 1} of {MEMORY_CARDS.length}
          </Text>
        </View>
        <View style={styles.segment}>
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
        </View>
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
            <View style={[styles.dot, i === index && styles.dotOn]} />
          </Pressable>
        ))}
      </View>

      <View style={[styles.foot, { paddingBottom: insets.bottom + SPACING.md }]}>
        <Arrow icon="chevron-left" label="Previous card" onPress={() => go(index - 1)} disabled={index === 0} hydrated={hydrated} />
        {drills.length > 0 ? (
          <PillButton
            title="Practice"
            onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "drill", failure: drills[Math.floor(Math.random() * drills.length)] } })}
            style={styles.action}
            accessibilityLabel={`Practice ${card.title} in the simulator`}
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
        <Arrow icon="chevron-right" label="Next card" onPress={() => go(index + 1)} disabled={index === MEMORY_CARDS.length - 1} hydrated={hydrated} />
      </View>
    </View>
  );
}

function Arrow({
  icon,
  label,
  onPress,
  disabled,
  hydrated,
}: {
  icon: "chevron-left" | "chevron-right";
  label: string;
  onPress: () => void;
  disabled: boolean;
  hydrated: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed, disabled && styles.arrowOff]}
    >
      {hydrated && <MaterialIcons name={icon} size={32} color={INK.text} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
    width: 46,
    height: 46,
  },
  barTitle: {
    flex: 1,
  },
  title: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "700",
  },
  count: {
    color: INK.text2,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  segment: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 23,
    backgroundColor: INK.raised,
  },
  segmentItem: {
    paddingHorizontal: SPACING.lg,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
  },
  segmentOn: {
    backgroundColor: INK.button,
  },
  segmentText: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "500",
  },
  segmentTextOn: {
    color: INK.onButton,
    fontWeight: "600",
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
    backgroundColor: INK.raisedPressed,
  },
  dotOn: {
    width: 22,
    backgroundColor: INK.text,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    width: "100%",
    maxWidth: CARD.maxWidth + 2 * SPACING.xl,
    alignSelf: "center",
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
  },
  arrow: {
    width: INK.pillHeight,
    height: INK.pillHeight,
    borderRadius: INK.pillHeight / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.raised,
  },
  arrowPressed: {
    backgroundColor: INK.raisedPressed,
  },
  arrowOff: {
    opacity: 0.35,
  },
  action: {
    flex: 1,
  },
});
