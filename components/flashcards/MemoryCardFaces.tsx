// A memory item's flashcard, both faces. The front: the procedure's name,
// what the crew hears and sees, and the callout, to recall the items from;
// the back: the items in the QRH's order, numbered, under the conditions
// they are printed in, each as the QRH sets a line (the item, dots, the
// action). In Test the actions are hidden until each is tapped.
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown, useReducedMotion } from "react-native-reanimated";

import { INK, SPACING } from "@/components/flightgame/theme";
import { stepCount, type CardStep, type MemoryCard } from "@/data/memoryitems";

import CardSurface from "./CardSurface";
import { faceStyles, useFace } from "./face";
import { ACTOR_LABEL, TONE } from "./look";

export function MemoryCardFront({ card, onFlip, kicker }: { card: MemoryCard; onFlip: () => void; kicker?: string }) {
  const face = useFace();
  const styles = stylesOf(face);
  const { icon } = TONE[card.tone];
  const prompt = [card.title, card.subtitle, ...(card.hear ?? []), ...(card.see ?? []), card.callout]
    .filter(Boolean).join(". ");
  return (
    <CardSurface style={styles.fill}>
      {/* Keep the whole prompt reachable on a short screen or with larger
          text. A tiny inner scroller used to hide the last visual cues. */}
      <ScrollView style={styles.fill} contentContainerStyle={styles.scrollFront}>
        <Pressable
          style={styles.front}
          onPress={onFlip}
          accessibilityRole="button"
          accessibilityLabel={`${prompt}. Turn over for the items.`}
        >
          <View style={styles.frontTop}>
            <View style={styles.iconWell}>
              <MaterialIcons name={icon} size={26} color={face.sky} />
            </View>
            <Text style={styles.phase}>{kicker ?? card.phase}</Text>
            <View style={styles.stepsBadge}>
              <Text style={styles.stepsBadgeText}>{stepCount(card)} items</Text>
            </View>
          </View>
          <Text style={styles.title}>
            {card.title}
          </Text>
          {card.subtitle ? <Text style={styles.subtitle}>{card.subtitle}</Text> : null}

          <View style={styles.cues}>
            {card.hear && card.hear.length > 0 ? (
              <Cue icon="hearing" label="You hear">
                <View style={styles.chips}>
                  {card.hear.map((h) => (
                    <View key={h} style={styles.auralChip}>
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
                <Text style={styles.calloutLabel}>Your callout</Text>
                <Text style={styles.calloutText}>{card.callout}</Text>
              </View>
            ) : null}
            <View style={styles.hint}>
              <MaterialIcons name="touch-app" size={16} color={face.text3} />
              <Text style={styles.hintText}>Tap to see the items</Text>
            </View>
          </View>
        </Pressable>
      </ScrollView>
    </CardSurface>
  );
}

function Cue({ icon, label, children }: { icon: "hearing" | "remove-red-eye"; label: string; children: React.ReactNode }) {
  const face = useFace();
  const styles = stylesOf(face);
  return (
    <View style={styles.cue}>
      <View style={styles.cueHead}>
        <MaterialIcons name={icon} size={15} color={face.text3} />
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
  const face = useFace();
  const styles = stylesOf(face);
  return (
    <CardSurface style={styles.fill}>
      <Pressable
        onPress={onFlip}
        disabled={!onFlip}
        style={styles.backHead}
        accessibilityRole={onFlip ? "button" : undefined}
        accessibilityLabel={onFlip ? `${card.title}. Turn back to the front.` : undefined}
      >
        <View style={styles.backHeadWords}>
          <Text style={styles.backKicker}>{heading}</Text>
          <Text style={styles.backTitle} numberOfLines={1} adjustsFontSizeToFit>
            {card.title}
          </Text>
        </View>
        {onFlip ? (
          <View style={styles.flipButton}>
            <MaterialIcons name="flip" size={18} color={face.text} />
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
  const face = useFace();
  const styles = stylesOf(face);
  const reduce = useReducedMotion();
  // Each block's first number: the steps count on across the blocks.
  const starts = card.blocks.map((_, bi) => card.blocks.slice(0, bi).reduce((a, b) => a + b.steps.length, 0));
  return (
    <View style={styles.blocks}>
      {card.caution ? (
        <View style={styles.caution}>
          <MaterialIcons name="priority-high" size={16} color={face.caution} />
          <Text style={styles.cautionText}>{card.caution}</Text>
        </View>
      ) : null}
      {card.blocks.map((b, bi) => (
        <View key={bi} style={styles.block}>
          {b.when || b.reference ? (
            <View style={styles.when}>
              <View style={[styles.whenBar, b.reference && styles.whenBarReference]} />
              <Text style={[styles.whenText, b.reference && styles.whenTextReference]}>{b.when ?? ""}</Text>
              {b.reference ? <Text style={styles.refTag}>QRH, not memory</Text> : null}
            </View>
          ) : null}
          {b.steps.map((s, si) => {
            const k = starts[bi] + si + 1;
            return (
              <Animated.View key={`${bi}-${k}`} entering={reduce ? undefined : FadeInDown.delay(60 + k * 45).springify().damping(18)}>
                {/* Keyed by the mode: Test hides every action again. */}
                <Step key={test ? "test" : "learn"} n={k} step={s} test={test} reference={b.reference} />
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

// `reference`: a step the QRH has but not as a memory item, all in the second
// grey, which reads on either face (a fade over the block did not).
function Step({ n, step, test, reference }: { n: number; step: CardStep; test: boolean; reference?: boolean }) {
  const styles = stylesOf(useFace());
  const [shown, setShown] = useState(!test);
  const inline = step.item.length + step.action.length + (step.actor && step.actor !== "PF" ? 5 : 0) <= INLINE_CHARS;
  const action = shown ? (
    <Animated.Text entering={test ? FadeIn.duration(220) : undefined} style={[styles.action, reference && styles.quiet, !inline && styles.actionBelow]}>
      {step.action}
    </Animated.Text>
  ) : (
    <Pressable
      onPress={() => setShown(true)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Reveal the action for ${step.item}`}
      style={({ pressed }) => [styles.hidden, !inline && styles.actionBelow, pressed && styles.hiddenPressed]}
    >
      <Text style={[styles.hiddenText, reference && styles.quiet]}>Tap to reveal</Text>
    </Pressable>
  );
  return (
    <View style={styles.step}>
      <View style={styles.number}>
        <Text style={[styles.numberText, reference && styles.quiet]}>{n}</Text>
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

const stylesOf = faceStyles((face) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  scrollFront: { flexGrow: 1 },
  front: {
    flexGrow: 1,
    padding: SPACING.lg,
  },
  frontTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  phase: {
    flex: 1,
    color: face.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  stepsBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: face.field,
  },
  stepsBadgeText: {
    color: face.text,
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  iconWell: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: face.field,
  },
  title: {
    color: face.text,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "700",
    letterSpacing: -0.6,
    marginTop: SPACING.md,
  },
  subtitle: {
    color: face.text2,
    fontSize: 15,
    fontWeight: "500",
    marginTop: 4,
  },
  cues: {
    marginTop: SPACING.lg,
    gap: SPACING.md,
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
    color: face.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  auralChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: face.field,
  },
  auralText: {
    color: face.text,
    fontSize: 15,
    fontWeight: "500",
  },
  seeText: {
    color: face.text,
    fontSize: 16,
    lineHeight: 22,
  },
  frontFoot: {
    marginTop: "auto",
    gap: SPACING.md,
    paddingTop: SPACING.lg,
  },
  callout: {
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: face.field,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  calloutLabel: {
    color: face.text2,
    fontSize: 13,
    fontWeight: "500",
  },
  calloutText: {
    color: face.text,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 2,
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  hintText: {
    color: face.text2,
    flexShrink: 1,
    fontSize: 13,
  },
  backHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingTop: 20,
    paddingBottom: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: face.edge,
  },
  backHeadWords: {
    flex: 1,
  },
  backKicker: {
    color: face.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  backTitle: {
    color: face.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    marginTop: 2,
  },
  flipButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: face.field,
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
    borderRadius: 14,
    borderCurve: "continuous",
    padding: SPACING.md,
    backgroundColor: face.field,
  },
  cautionText: {
    flex: 1,
    color: face.text,
    fontSize: 15,
    lineHeight: 20,
  },
  block: {
    gap: 10,
  },
  when: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  whenBar: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: face.text,
  },
  whenBarReference: {
    backgroundColor: face.text3,
  },
  whenText: {
    flexShrink: 1,
    color: face.text,
    fontSize: 15,
    fontWeight: "600",
  },
  whenTextReference: {
    color: face.text2,
  },
  refTag: {
    color: face.text3,
    fontSize: 12,
    fontWeight: "500",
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
    backgroundColor: face.field,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -2,
  },
  numberText: {
    color: face.text,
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
    color: face.text2,
    fontSize: 15,
    fontWeight: "600",
    flexShrink: 1,
  },
  dots: {
    flex: 1,
    color: face.text3,
    fontSize: 13,
    overflow: "hidden",
  },
  action: {
    color: face.text,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  quiet: {
    color: face.text2,
  },
  actionBelow: {
    alignSelf: "flex-start",
  },
  hidden: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: face.text3,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  hiddenPressed: {
    opacity: 0.6,
  },
  hiddenText: {
    color: face.text,
    fontSize: 13,
    fontWeight: "600",
  },
  actor: {
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: face.track,
  },
  actorText: {
    color: face.text,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  note: {
    color: face.text2,
    fontSize: 13,
    lineHeight: 18,
  },
  afterwards: {
    color: face.text2,
    fontSize: 14,
    lineHeight: 19,
    marginTop: SPACING.xl,
  },
  ref: {
    color: face.text3,
    fontSize: 12,
    marginTop: SPACING.md,
  },
}));
