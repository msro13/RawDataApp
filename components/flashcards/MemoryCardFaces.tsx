// A memory item's flashcard, both faces. The front: the procedure's name,
// what the crew hears and sees, and the callout, to recall the items from;
// the back: the items in the QRH's order, numbered, under the conditions
// they are printed in, each as the QRH sets a line (the item, dots, the
// action). In Test the actions are hidden until each is tapped.
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown, useReducedMotion } from "react-native-reanimated";

import { HOME, SPACING, alpha } from "@/components/flightgame/theme";
import { stepCount, type CardStep, type MemoryCard } from "@/data/memoryitems";

import CardSurface from "./CardSurface";
import { ACTOR_LABEL, glow, TONE } from "./look";

export function MemoryCardFront({ card, onFlip, kicker }: { card: MemoryCard; onFlip: () => void; kicker?: string }) {
  const { tint, icon } = TONE[card.tone];
  return (
    <CardSurface tint={tint} style={styles.fill}>
      <Pressable
        style={styles.front}
        onPress={onFlip}
        accessibilityRole="button"
        accessibilityLabel={`${card.title}. Turn over for the items.`}
      >
        <View style={styles.frontTop}>
          <Text style={styles.phase}>{kicker ?? card.phase.toUpperCase()}</Text>
          <View style={[styles.stepsBadge, { borderColor: alpha(tint, 0.5) }]}>
            <Text style={styles.stepsBadgeText}>{stepCount(card)} items</Text>
          </View>
        </View>
        <View style={[styles.iconWell, { backgroundColor: alpha(tint, 0.24), borderColor: alpha(tint, 0.55), boxShadow: glow(tint) }]}>
          <MaterialIcons name={icon} size={38} color={tint} />
        </View>
        <Text style={styles.title} adjustsFontSizeToFit numberOfLines={2}>
          {card.title}
        </Text>
        {card.subtitle ? <Text style={styles.subtitle}>{card.subtitle}</Text> : null}

        <View style={styles.cues}>
          {card.hear && card.hear.length > 0 ? (
            <Cue icon="hearing" label="You hear">
              <View style={styles.chips}>
                {card.hear.map((h) => (
                  <View key={h} style={[styles.auralChip, { backgroundColor: alpha(tint, 0.16), borderColor: alpha(tint, 0.42) }]}>
                    <Text style={styles.auralText}>{`“${h}”`}</Text>
                  </View>
                ))}
              </View>
            </Cue>
          ) : null}
          {card.see && card.see.length > 0 ? (
            <Cue icon="remove-red-eye" label="You see">
              {card.see.map((s) => (
                <Text key={s} style={styles.seeText}>
                  {s}
                </Text>
              ))}
            </Cue>
          ) : null}
        </View>

        <View style={styles.frontFoot}>
          {card.callout ? (
            <View style={styles.callout}>
              <Text style={styles.calloutLabel}>YOUR CALLOUT</Text>
              <Text style={styles.calloutText}>{card.callout}</Text>
            </View>
          ) : null}
          <View style={styles.hint}>
            <MaterialIcons name="touch-app" size={16} color={HOME.text3} />
            <Text style={styles.hintText}>Recall the items, then tap to turn over</Text>
          </View>
        </View>
      </Pressable>
    </CardSurface>
  );
}

function Cue({ icon, label, children }: { icon: "hearing" | "remove-red-eye"; label: string; children: React.ReactNode }) {
  return (
    <View style={styles.cue}>
      <View style={styles.cueHead}>
        <MaterialIcons name={icon} size={15} color={HOME.text3} />
        <Text style={styles.cueLabel}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

export function MemoryCardBack({
  card,
  onFlip,
  test = false,
  heading = "In order",
}: {
  card: MemoryCard;
  onFlip?: () => void;
  test?: boolean;
  heading?: string;
}) {
  const { tint } = TONE[card.tone];
  return (
    <CardSurface tint={tint} style={styles.fill}>
      <Pressable
        onPress={onFlip}
        disabled={!onFlip}
        style={styles.backHead}
        accessibilityRole={onFlip ? "button" : undefined}
        accessibilityLabel={onFlip ? `${card.title}. Turn back to the front.` : undefined}
      >
        <View style={styles.backHeadWords}>
          <Text style={[styles.backKicker, { color: tint }]}>{heading.toUpperCase()}</Text>
          <Text style={styles.backTitle} numberOfLines={1} adjustsFontSizeToFit>
            {card.title}
          </Text>
        </View>
        {onFlip ? (
          <View style={styles.flipButton}>
            <MaterialIcons name="flip" size={18} color={HOME.text} />
          </View>
        ) : null}
      </Pressable>
      <ScrollView style={styles.fill} contentContainerStyle={styles.backBody} showsVerticalScrollIndicator={false}>
        <ProcedureSteps card={card} test={test} />
        {card.afterwards ? <Text style={styles.afterwards}>{card.afterwards}</Text> : null}
        <Text style={styles.ref}>{card.ref}</Text>
      </ScrollView>
    </CardSurface>
  );
}

// The items, numbered on across the blocks; each block under its condition.
export function ProcedureSteps({ card, test = false }: { card: MemoryCard; test?: boolean }) {
  const { tint } = TONE[card.tone];
  const reduce = useReducedMotion();
  // Each block's first number: the steps count on across the blocks.
  const starts = card.blocks.map((_, bi) => card.blocks.slice(0, bi).reduce((a, b) => a + b.steps.length, 0));
  return (
    <View style={styles.blocks}>
      {card.caution ? (
        <View style={[styles.caution, { borderColor: alpha(HOME.orange, 0.45), backgroundColor: alpha(HOME.orange, 0.1) }]}>
          <MaterialIcons name="priority-high" size={16} color={HOME.orange} />
          <Text style={styles.cautionText}>{card.caution}</Text>
        </View>
      ) : null}
      {card.blocks.map((b, bi) => (
        <View key={bi} style={[styles.block, b.reference && styles.blockReference]}>
          {b.when || b.reference ? (
            <View style={styles.when}>
              <View style={[styles.whenBar, { backgroundColor: b.reference ? HOME.text3 : tint }]} />
              <Text style={[styles.whenText, { color: b.reference ? HOME.text2 : tint }]}>{(b.when ?? "").toUpperCase()}</Text>
              {b.reference ? <Text style={styles.refTag}>QRH, NOT MEMORY</Text> : null}
            </View>
          ) : null}
          {b.steps.map((s, si) => {
            const k = starts[bi] + si + 1;
            return (
              <Animated.View key={`${bi}-${k}`} entering={reduce ? undefined : FadeInDown.delay(60 + k * 45).springify().damping(18)}>
                {/* Keyed by the mode: Test hides every action again. */}
                <Step key={test ? "test" : "learn"} n={k} step={s} tint={b.reference ? HOME.text2 : tint} test={test} />
              </Animated.View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// Short lines as the QRH sets them, the action at the end after the dots;
// longer ones with the action under its item.
const INLINE_CHARS = 24;

function Step({ n, step, tint, test }: { n: number; step: CardStep; tint: string; test: boolean }) {
  const [shown, setShown] = useState(!test);
  const inline = step.item.length + step.action.length + (step.actor && step.actor !== "PF" ? 5 : 0) <= INLINE_CHARS;
  const action = shown ? (
    <Animated.Text entering={test ? FadeIn.duration(220) : undefined} style={[styles.action, { color: tint }, !inline && styles.actionBelow]}>
      {step.action}
    </Animated.Text>
  ) : (
    <Pressable
      onPress={() => setShown(true)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Reveal the action for ${step.item}`}
      style={({ pressed }) => [styles.hidden, { borderColor: alpha(tint, 0.5) }, !inline && styles.actionBelow, pressed && styles.hiddenPressed]}
    >
      <Text style={[styles.hiddenText, { color: tint }]}>Tap to reveal</Text>
    </Pressable>
  );
  return (
    <View style={styles.step}>
      <View style={[styles.number, { backgroundColor: alpha(tint, 0.2), borderColor: alpha(tint, 0.5) }]}>
        <Text style={styles.numberText}>{n}</Text>
      </View>
      <View style={styles.stepBody}>
        <View style={styles.line}>
          <Text style={styles.item}>{step.item}</Text>
          {step.actor && step.actor !== "PF" ? (
            <View style={styles.actor}>
              <Text style={styles.actorText}>{ACTOR_LABEL[step.actor]}</Text>
            </View>
          ) : null}
          {inline ? (
            <>
              <Text style={styles.dots} numberOfLines={1} ellipsizeMode="clip">
                {" ·······································································"}
              </Text>
              {action}
            </>
          ) : null}
        </View>
        {inline ? null : action}
        {step.note ? <Text style={styles.note}>{step.note}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  front: {
    flex: 1,
    padding: SPACING.xl,
    paddingTop: 22,
  },
  frontTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  phase: {
    color: HOME.text2,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  stepsBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  stepsBadgeText: {
    color: HOME.text,
    fontSize: 12,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  iconWell: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.xl,
  },
  title: {
    color: HOME.text,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: SPACING.lg,
  },
  subtitle: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "500",
    marginTop: 4,
  },
  cues: {
    marginTop: SPACING.xl,
    gap: SPACING.lg,
  },
  cue: {
    gap: 6,
  },
  cueHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cueLabel: {
    color: HOME.text3,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  auralChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  auralText: {
    color: HOME.text,
    fontSize: 14,
    fontWeight: "600",
  },
  seeText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 20,
  },
  frontFoot: {
    marginTop: "auto",
    gap: SPACING.md,
    paddingTop: SPACING.lg,
  },
  callout: {
    borderRadius: 18,
    borderCurve: "continuous",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  calloutLabel: {
    color: HOME.text3,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  calloutText: {
    color: HOME.text,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 2,
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  hintText: {
    color: HOME.text3,
    fontSize: 13,
  },
  backHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingTop: 20,
    paddingBottom: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HOME.edge,
  },
  backHeadWords: {
    flex: 1,
  },
  backKicker: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  backTitle: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 2,
  },
  flipButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  backBody: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  blocks: {
    gap: SPACING.lg,
  },
  caution: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: SPACING.md,
  },
  cautionText: {
    flex: 1,
    color: HOME.text,
    fontSize: 14,
    lineHeight: 19,
  },
  block: {
    gap: 10,
  },
  blockReference: {
    opacity: 0.78,
  },
  when: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  whenBar: {
    width: 3,
    height: 14,
    borderRadius: 2,
  },
  whenText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  refTag: {
    color: HOME.text3,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginLeft: "auto",
  },
  step: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  number: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -2,
  },
  numberText: {
    color: HOME.text,
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  stepBody: {
    flex: 1,
    gap: 3,
  },
  line: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  item: {
    color: HOME.text,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
  },
  dots: {
    flex: 1,
    color: HOME.text3,
    fontSize: 13,
    overflow: "hidden",
  },
  action: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  actionBelow: {
    alignSelf: "flex-start",
  },
  hidden: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  hiddenPressed: {
    opacity: 0.6,
  },
  hiddenText: {
    fontSize: 13,
    fontWeight: "700",
  },
  actor: {
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: alpha(HOME.indigo, 0.22),
  },
  actorText: {
    color: HOME.indigo,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
  },
  afterwards: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    marginTop: SPACING.xl,
  },
  ref: {
    color: HOME.text3,
    fontSize: 12,
    marginTop: SPACING.md,
  },
});
