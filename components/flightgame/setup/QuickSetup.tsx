// The approach setup as a few quick questions, shown until a first approach
// has been set up (choices.ts saves them): where to join the localizer, at
// what angle, from which side (not asked when established), the tower's
// wind, the turbulence, and the visibility with the cloud base. One question at a time, answered with a tap that
// moves on to the next; the navigation display above shows the approach as
// it takes shape. Then a Ready card: start the approach, or fine-tune it on
// the full setup screen. The stick sensitivity keeps its setting (Low by
// default) and is changed there. Shared by both setup screens, on paper
// (theme.ts PAPER) like them: the answers are ivory tiles, the chosen one
// ink.
import React, { useMemo, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";

import NavDisplay from "@/components/flightgame/setup/NavDisplay";
import { COLORS, PAPER, PFD_FONT, PFD_FONT_BOLD, RADIUS, SPACING, TYPE } from "@/components/flightgame/theme";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { windComponents } from "@/sim/world/wind";

import type { SetupChoices } from "./choices";
import { planText, RUNWAY_COURSE_DEG, RUNWAY_ID, weatherText, whereText } from "./describe";
import { TURBULENCE, VISIBILITY, visibilityText, WIND_PRESETS, windLabel } from "./weather";

type Props = {
  initial: SetupChoices;
  gsInterceptNm: number;
  onStart: (c: SetupChoices) => void; // the Ready card's Start approach
  onFineTune: (c: SetupChoices) => void; // to the full setup screen (also Skip)
  onMenu: () => void;
};

type Step = "dist" | "angle" | "side" | "wind" | "turbulence" | "visibility" | "ready";
const ORDER: Step[] = ["dist", "angle", "side", "wind", "turbulence", "visibility", "ready"];
// Established on the localizer (0°) there is no side to join from.
const stepsFor = (angle: number) => ORDER.filter((s) => s !== "side" || angle > 0);

const DISTANCES = [3, 5, 7, 10, 12, 15, 20];
const ANGLES = [0, 20, 30, 45, 60, 90];
const TURBULENCE_HINT: Record<string, string> = { NONE: "smooth air", LIGHT: "light bumps", MODERATE: "bumpy" };
// Each visibility in two short lines: the cloud base, then how far.
const visibilityLines = (p: (typeof VISIBILITY)[number]) => [
  p.cloudBaseFt === undefined ? "no cloud" : `cloud ${p.cloudBaseFt} ft`,
  p.visibilityM >= 1500 ? `${p.visibilityM / 1000} km` : `RVR ${p.visibilityM} m`,
];
const ADVANCE_MS = 160; // the chosen answer shows before the next question
const CARD_H = 344; // the question card, so the map keeps its size
const CARD_W_LANDSCAPE = 400;
const COMPACT_H = 520; // a phone on its side: a tighter card and answers
const ND_ZOOM = 1.25;
const BEZEL = 3; // the dark frame around the navigation display

type Option<T> = { value: T; label: string; sub?: string[]; icon?: React.ComponentProps<typeof MaterialIcons>["name"] };

// The answers, in rows of `columns`, each a large tap target; the current
// answer is outlined.
function Options<T>({
  options,
  value,
  columns,
  compact,
  onPick,
}: {
  options: Option<T>[];
  value: T;
  columns: number;
  compact: boolean;
  onPick: (v: T) => void;
}) {
  const rows: Option<T>[][] = [];
  for (let i = 0; i < options.length; i += columns) rows.push(options.slice(i, i + columns));
  return (
    <View style={styles.grid}>
      {rows.map((row, r) => (
        <View key={r} style={styles.gridRow}>
          {row.map((o) => {
            const on = o.value === value;
            return (
              <Pressable
                key={String(o.value)}
                onPress={() => onPick(o.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [
                  styles.chip,
                  compact && styles.chipCompact,
                  on && styles.chipOn,
                  pressed && styles.chipPressed,
                ]}
              >
                {o.icon && <MaterialIcons name={o.icon} size={22} color={on ? PAPER.onInk : PAPER.ink} />}
                <Text style={[styles.chipLabel, o.label.length > 7 && styles.chipLabelLong, on && styles.chipLabelOn]} numberOfLines={1}>
                  {o.label}
                </Text>
                {o.sub?.map((line) => (
                  <Text key={line} style={[styles.chipSub, on && styles.chipSubOn, compact && styles.chipSubCompact]} numberOfLines={1}>
                    {line}
                  </Text>
                ))}
              </Pressable>
            );
          })}
          {/* Keep the last row's tiles the size of the others. */}
          {Array.from({ length: columns - row.length }, (_, i) => (
            <View key={`pad${i}`} style={styles.chipPad} />
          ))}
        </View>
      ))}
    </View>
  );
}

// The wind on the runway in two short lines: head or tail, then across.
function windLines(i: number): string[] {
  const w = WIND_PRESETS[i];
  if (w.speedKt <= 0) return ["still air"];
  const { headKt, crossKt } = windComponents(w.fromDeg, w.speedKt, RUNWAY_COURSE_DEG);
  const lines: string[] = [];
  const head = Math.round(headKt);
  const cross = Math.round(crossKt);
  if (head !== 0) lines.push(`${head > 0 ? "head" : "tail"} ${Math.abs(head)} kt`);
  if (cross !== 0) lines.push(`cross ${Math.abs(cross)} ${cross > 0 ? "R" : "L"}`);
  return lines;
}

export default function QuickSetup({ initial, gsInterceptNm, onStart, onFineTune, onMenu }: Props) {
  const [c, setC] = useState<SetupChoices>(initial);
  const [step, setStep] = useState<Step>("dist");
  const [back, setBack] = useState(false); // which way the cards slide
  const [chart, setChart] = useState({ w: 0, h: 0 });
  const busy = useRef(false);
  const { width: winW, height: winH } = useWindowDimensions();
  const landscape = winW > winH;
  const compact = landscape && winH < COMPACT_H;

  const wind = useMemo(() => ({ ...WIND_PRESETS[c.windIndex], turbulence: c.turbulence }), [c.windIndex, c.turbulence]);
  const start: GameStart = useMemo(
    () => ({ distNm: c.dist, angleDeg: c.angle, side: c.side, wind }),
    [c.dist, c.angle, c.side, wind]
  );
  const plan = useMemo(() => gameStartPlan(start), [start]);
  // What each distance would start in: the configuration and the gear.
  const distOptions: Option<number>[] = useMemo(
    () =>
      DISTANCES.map((d) => {
        const p = gameStartPlan({ ...start, distNm: d });
        return { value: d, label: `${d} NM`, sub: [p.conf === "0" ? "clean" : `CONF ${p.conf}`, ...(p.gearDown ? ["gear down"] : [])] };
      }),
    [start]
  );

  const steps = stepsFor(c.angle);
  const at = steps.indexOf(step);

  const goTo = (next: Step, backwards: boolean) => {
    setBack(backwards);
    setStep(next);
  };
  // An answer: shown chosen for a moment, then the next question.
  const answer = (patch: Partial<SetupChoices>) => {
    if (busy.current) return;
    busy.current = true;
    Haptics.selectionAsync().catch(() => {});
    const next = { ...c, ...patch };
    setC(next);
    const order = stepsFor(next.angle);
    setTimeout(() => {
      busy.current = false;
      goTo(order[order.indexOf(step) + 1], false);
    }, ADVANCE_MS);
  };
  const previous = () => {
    if (at > 0 && !busy.current) goTo(steps[at - 1], true);
  };

  const onChartLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setChart({ w: Math.round(width), h: Math.round(height) });
  };

  let question = "";
  let hint = "";
  let body: React.ReactNode = null;
  switch (step) {
    case "dist":
      question = "Where do you join the localizer?";
      hint = `Distance on final to runway ${RUNWAY_ID}`;
      body = (
        <Options options={distOptions} value={c.dist} columns={3} compact={compact} onPick={(dist) => answer({ dist })} />
      );
      break;
    case "angle":
      question = "At what angle?";
      hint = "0° starts established on the localizer";
      body = (
        <Options
          options={ANGLES.map((a) => ({ value: a, label: `${a}°`, sub: [a === 0 ? "established" : "intercept"] }))}
          value={c.angle}
          columns={3}
          compact={compact}
          onPick={(angle) => answer({ angle })}
        />
      );
      break;
    case "side":
      question = "From which side?";
      hint = "Seen inbound, towards the runway";
      body = (
        <Options
          options={[
            { value: "L" as const, label: "Left", sub: ["turn left onto it"], icon: "turn-left" as const },
            { value: "R" as const, label: "Right", sub: ["turn right onto it"], icon: "turn-right" as const },
          ]}
          value={c.side}
          columns={2}
          compact={compact}
          onPick={(side) => answer({ side })}
        />
      );
      break;
    case "wind":
      question = "What is the wind?";
      hint = `Tower wind for runway ${RUNWAY_ID}`;
      body = (
        <Options
          options={WIND_PRESETS.map((w, i) => ({ value: i, label: windLabel(w), sub: windLines(i) }))}
          value={c.windIndex}
          columns={3}
          compact={compact}
          onPick={(windIndex) => answer({ windIndex })}
        />
      );
      break;
    case "turbulence":
      question = "Any turbulence?";
      hint = "Bumps on top of the wind and its gusts";
      body = (
        <Options
          options={TURBULENCE.map((t) => ({ value: t.value, label: t.label, sub: [TURBULENCE_HINT[t.value]] }))}
          value={c.turbulence}
          columns={3}
          compact={compact}
          onPick={(turbulence) => answer({ turbulence })}
        />
      );
      break;
    case "visibility":
      question = "How far can you see?";
      hint = "The cloud base and visibility at the runway";
      body = (
        <Options
          options={VISIBILITY.map((p) => ({ value: p.value, label: p.label, sub: visibilityLines(p) }))}
          value={c.visibility}
          columns={2}
          compact={compact}
          onPick={(visibility) => answer({ visibility })}
        />
      );
      break;
    case "ready":
      question = "Ready";
      body = (
        <View style={styles.ready}>
          <Text style={styles.where}>{whereText(c, plan)}</Text>
          <Text style={styles.plan}>{planText(plan)}</Text>
          <Text style={styles.weather}>{weatherText(wind, c.turbulence)}</Text>
          <Text style={styles.weather}>{visibilityText(c.visibility)}</Text>
          <View style={styles.readyButtons}>
            <Pressable
              style={({ pressed }) => [styles.start, pressed && styles.startPressed]}
              onPress={() => onStart(c)}
              accessibilityRole="button"
            >
              <MaterialIcons name="flight-land" size={22} color={PAPER.onAccent} />
              <Text style={styles.startText}>Start approach</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
              onPress={() => onFineTune(c)}
              accessibilityRole="button"
            >
              <MaterialIcons name="tune" size={18} color={PAPER.ink} />
              <Text style={styles.secondaryText}>Fine-tune</Text>
            </Pressable>
          </View>
        </View>
      );
      break;
  }

  const card = (
    <View style={[styles.card, compact && styles.cardCompact, landscape ? { width: CARD_W_LANDSCAPE } : { height: CARD_H }]}>
      <Animated.View key={step} entering={(back ? FadeInLeft : FadeInRight).duration(220)} style={styles.cardInner}>
        <Text style={styles.question}>{question}</Text>
        {hint !== "" && <Text style={styles.hint}>{hint}</Text>}
        {/* Scrolls only where a short window cannot hold the answers. */}
        <ScrollView
          style={styles.answers}
          contentContainerStyle={styles.answersContent}
          bounces={false}
          overScrollMode="never"
        >
          {body}
        </ScrollView>
      </Animated.View>
      <View style={styles.cardFooter}>
        {at > 0 ? (
          <Pressable onPress={previous} hitSlop={8} accessibilityRole="button" style={styles.backButton}>
            <MaterialIcons name="chevron-left" size={22} color={PAPER.ink2} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <View style={styles.dots}>
          {steps.map((s, i) => (
            <View key={s} style={[styles.dot, i <= at && styles.dotDone, i === at && styles.dotNow]} />
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Pressable
          onPress={onMenu}
          hitSlop={8}
          style={({ pressed }) => [styles.icon, pressed && styles.iconPressed]}
          accessibilityRole="button"
          accessibilityLabel="Menu"
        >
          <MaterialIcons name="menu" size={24} color={PAPER.ink} />
        </Pressable>
        <Text style={styles.title}>Quick setup</Text>
        {step !== "ready" && (
          <Pressable onPress={() => onFineTune(c)} hitSlop={8} accessibilityRole="button" style={styles.skip}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        )}
      </View>
      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={styles.bezel}>
          <View style={styles.chart} onLayout={onChartLayout}>
            {chart.w > 0 && (
              <NavDisplay
                width={chart.w}
                height={chart.h}
                start={start}
                plan={plan}
                runwayId={RUNWAY_ID}
                gsInterceptNm={gsInterceptNm}
                zoom={ND_ZOOM}
              />
            )}
          </View>
        </View>
        {card}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PAPER.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
    gap: SPACING.xs,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPressed: {
    backgroundColor: PAPER.pressed,
  },
  title: {
    ...TYPE.serifTitle,
    color: PAPER.ink,
    flex: 1,
  },
  skip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  skipText: {
    ...TYPE.subtitle,
    color: PAPER.ink2,
  },
  body: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
  },
  bodyLandscape: {
    flexDirection: "row",
  },
  // The navigation display: a black instrument in a dark bezel on the paper.
  bezel: {
    flex: 1,
    padding: BEZEL,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: PAPER.bezelEdge,
    backgroundColor: PAPER.bezel,
  },
  chart: {
    flex: 1,
    borderRadius: RADIUS.lg - BEZEL - 1,
    overflow: "hidden",
    backgroundColor: COLORS.black,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.card,
    overflow: "hidden",
  },
  cardCompact: {
    paddingVertical: SPACING.md,
  },
  cardInner: {
    flex: 1,
    gap: SPACING.sm,
  },
  answers: {
    flex: 1,
  },
  answersContent: {
    flexGrow: 1,
  },
  question: {
    ...TYPE.serifTitle,
    fontSize: 22,
    color: PAPER.ink,
  },
  hint: {
    ...TYPE.detail,
    color: PAPER.ink2,
    marginTop: -SPACING.xs,
  },
  grid: {
    marginTop: SPACING.xs,
    gap: SPACING.sm,
  },
  gridRow: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  chip: {
    flex: 1,
    minHeight: 60,
    paddingVertical: SPACING.xs + 2, // the winds' three rows fit the card
    paddingHorizontal: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.field,
    alignItems: "center",
    justifyContent: "center",
  },
  chipCompact: {
    minHeight: 48,
    paddingVertical: SPACING.xs,
  },
  chipOn: {
    borderColor: PAPER.ink,
    backgroundColor: PAPER.ink,
  },
  chipPressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: PAPER.pressed,
  },
  chipPad: {
    flex: 1,
  },
  chipLabel: {
    color: PAPER.ink,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 17,
  },
  chipLabelLong: {
    fontSize: 15, // a gusty wind (130/15G25) across a third of a phone
  },
  chipLabelOn: {
    color: PAPER.onInk,
  },
  chipSub: {
    color: PAPER.ink2,
    fontFamily: PFD_FONT,
    fontSize: 11,
    marginTop: 2,
  },
  chipSubOn: {
    color: PAPER.onInkMuted,
  },
  chipSubCompact: {
    marginTop: 0,
  },
  ready: {
    flex: 1,
    gap: SPACING.xs,
  },
  where: {
    ...TYPE.body,
    color: PAPER.ink,
  },
  plan: {
    ...TYPE.detail,
    color: PAPER.ink,
    fontFamily: PFD_FONT,
    fontSize: 11,
    letterSpacing: -0.2, // one line on a 390 pt wide phone
  },
  weather: {
    ...TYPE.detail,
    color: PAPER.ink2,
  },
  readyButtons: {
    marginTop: "auto",
    gap: SPACING.sm,
  },
  start: {
    height: 52,
    flexDirection: "row",
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: PAPER.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  startPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  startText: {
    ...TYPE.button,
    fontWeight: "600",
    color: PAPER.onAccent,
  },
  secondary: {
    height: 44,
    flexDirection: "row",
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: PAPER.edge,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryPressed: {
    backgroundColor: PAPER.pressed,
  },
  secondaryText: {
    ...TYPE.subtitle,
    fontSize: 15,
    color: PAPER.ink,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
    minHeight: 28,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: -SPACING.xs,
  },
  backText: {
    ...TYPE.subtitle,
    color: PAPER.ink2,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: RADIUS.full,
    backgroundColor: PAPER.edge,
  },
  dotDone: {
    backgroundColor: PAPER.ink2,
  },
  dotNow: {
    width: 18,
    backgroundColor: PAPER.accent,
  },
});
