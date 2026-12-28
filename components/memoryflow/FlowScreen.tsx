// A memory item step by step in the 3D cockpit (28 Dec 2026, the user: "I
// want to show the flow of the required actions during each memory in the 3d
// cockpit. As an option, the user can practice the memory item flying the
// plane"): the flight deck above, going to each control as its turn comes
// (FlowView.tsx), and under it (beside it in a wide window) the card's line,
// who does it and how far along it is; held, taken back or skipped with the
// buttons. Fly it opens the memory item's drill in the game.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { GameAircraft } from "@/components/aircraft/choice";
import { useGameAircraft } from "@/components/aircraft/store";
import { ACTOR_LABEL } from "@/components/flashcards/look";
import BarCapsule from "@/components/flightgame/BarCapsule";
import CockpitLoading from "@/components/flightgame/cockpit/CockpitLoading";
import { DECK_WAIT_MS } from "@/components/flightgame/cockpit/deckReady";
import CloseButton from "@/components/flightgame/landing/CloseButton";
import { INK, SPACING, UI } from "@/components/flightgame/theme";
import PageHead from "@/components/PageHead";
import { Dropdown } from "@/components/tester/Choice";
import { PillButton, RoundButton } from "@/components/ui/Ink";
import { useHydrated } from "@/components/ui/useHydrated";
import { type Flow, flowById, flowsOf, MEMORY_FLOWS } from "@/data/memoryFlows";
import { cardDrills } from "@/data/memoryitems";

import FlowView from "./FlowView";
import { flowLayout } from "./layout";
import { cardOf, goTo, isOver, lastOf, lineOf, type Playing, START, stepS, tick, toggle } from "./player";
import { useFlowSound } from "./useFlowSound";

const BAR_H = 44;

export default function FlowScreen() {
  const { card, flow: id } = useLocalSearchParams<{ card?: string; flow?: string }>();
  const aircraft = useGameAircraft(); // undefined while the device's choice is read
  const hydrated = useHydrated();
  const first = flowById(id) ?? flowsOf(card ?? "")[0] ?? MEMORY_FLOWS[0];
  const [flow, setFlow] = useState(first);
  if (!hydrated || !aircraft) return <View style={styles.page} />;
  return <Playback key={flow.id} aircraft={aircraft} flow={flow} onFlow={setFlow} />;
}

type Set = Playing & { stamp: number };

function Playback({ aircraft, flow, onFlow }: { aircraft: GameAircraft; flow: Flow; onFlow: (f: Flow) => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(false);
  // Where it is, as last set; it goes on from there by the clock.
  const [playing, setPlaying] = useState<Set>({ ...START, playing: false, stamp: 0 });
  const held = useRef({ p: playing, since: 0 });
  const set = useCallback((next: (p: Playing) => Playing) => {
    const { p, since } = held.current;
    const now = performance.now();
    const at = p.playing ? tick(flow, p, Math.min((now - since) / 1000, stepS(flow, p.at) - p.t - 1e-3)) : p;
    const made = { ...next(at), stamp: p.stamp + 1 };
    held.current = { p: made, since: now };
    setPlaying(made);
  }, [flow]);
  const moment = useCallback(() => {
    const { p, since } = held.current;
    return p.playing ? { ...p, t: Math.min(p.t + (performance.now() - since) / 1000, stepS(flow, p.at)) } : p;
  }, [flow]);

  // The next step as this one ends.
  useEffect(() => {
    if (!playing.playing) return;
    const left = (stepS(flow, playing.at) - playing.t) * 1000;
    const timer = setTimeout(() => set((p) => tick(flow, { ...p, t: stepS(flow, p.at) }, 0)), left);
    return () => clearTimeout(timer);
  }, [flow, playing, set]);
  const start = useCallback(() => {
    setReady(true);
    set(() => START);
  }, [set]);
  // A cockpit that never comes: the items without it.
  const lost = useCallback(() => {
    setFailed(true);
    start();
  }, [start]);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(lost, DECK_WAIT_MS);
    return () => clearTimeout(timer);
  }, [ready, lost]);
  useFlowSound(aircraft, flow, moment, ready, muted);

  const card = cardOf(flow);
  const flows = flowsOf(card.id);
  const drill = flow.drill ?? cardDrills(card)[0];
  const over = isOver(flow, playing);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  const { wide, view, side, foot } = flowLayout(width, height, insets);
  const top = insets.top + SPACING.xs;

  return (
    <View style={[styles.page, wide && styles.wide]}>
      <PageHead title={`${card.title}, step by step`} />
      <View style={{ width: view.w, height: view.h }}>
        {failed ? (
          <View style={styles.failed}>
            <Text style={styles.failedText}>The 3D cockpit cannot be drawn on this device. The actions are below, in their order.</Text>
          </View>
        ) : (
          <FlowView
            aircraft={aircraft}
            flow={flow}
            playing={playing}
            moment={moment}
            width={view.w}
            height={view.h}
            bar={top + BAR_H}
            foot={wide ? 0 : INK.cardRadius}
            onReady={start}
            onFailed={lost}
          />
        )}
        <View style={[styles.bar, { top, left: insets.left + SPACING.md, right: SPACING.md }]}>
          <CloseButton size={BAR_H - 4} label="Close" onPress={close} />
          <BarCapsule height={BAR_H - 4} style={styles.title}>
            <Text style={styles.titleText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{card.title}</Text>
          </BarCapsule>
          <RoundButton
            size={BAR_H - 4}
            fill={UI.barGlass}
            icon={muted ? "volume-off" : "volume-up"}
            label={muted ? "Sound on" : "Sound off"}
            onPress={() => setMuted(!muted)}
          />
        </View>
      </View>

      <View style={[styles.card, wide ? { width: side + insets.right, paddingRight: SPACING.xl + insets.right, justifyContent: "center" } : styles.sheet, { paddingBottom: foot }]}>
        <View style={styles.head}>
          {flows.length > 1 ? (
            <View style={styles.choice}>
              <Dropdown
                label="The situation"
                value={flow.id}
                options={flows.map((f) => f.id)}
                labelOf={(v) => flowById(v)?.title ?? v}
                onChange={(v) => {
                  const next = flowById(v);
                  if (next && next.id !== flow.id) onFlow(next);
                }}
              />
            </View>
          ) : (
            <Text style={styles.situation}>{flow.title}</Text>
          )}
          <Text style={styles.count}>{playing.at < 0 ? flow.steps.length === 1 ? "1 action" : `${flow.steps.length} actions` : `${playing.at + 1} of ${flow.steps.length}`}</Text>
        </View>
        <Segments flow={flow} playing={playing} />
        <Line flow={flow} at={playing.at} over={over} />
        <View style={styles.controls}>
          <RoundButton icon="chevron-left" label="The action before" size={INK.pillHeightSmall} iconSize={22} disabled={playing.at < 0} onPress={() => set((p) => goTo(flow, p, p.at - 1))} />
          <RoundButton
            icon={over ? "replay" : playing.playing ? "pause" : "play-arrow"}
            label={over ? "Again from the start" : playing.playing ? "Hold" : "Go on"}
            size={INK.pillHeightSmall}
            iconSize={22}
            onPress={() => set((p) => toggle(flow, p))}
          />
          <RoundButton icon="chevron-right" label="The next action" size={INK.pillHeightSmall} iconSize={22} disabled={playing.at >= lastOf(flow)} onPress={() => set((p) => goTo(flow, p, p.at + 1))} />
          {drill ? (
            <PillButton
              small
              icon="flight"
              title="Fly it"
              accessibilityLabel={`Practice ${card.title} flying the aircraft`}
              onPress={() => router.replace({ pathname: "/flightgame/play", params: { mode: "drill", failure: drill } })}
              style={styles.fly}
            />
          ) : (
            <PillButton
              small
              dark
              title="Flashcard"
              accessibilityLabel={`${card.title} as a flashcard`}
              onPress={() => router.replace({ pathname: "/flashcards", params: { card: card.id } })}
              style={styles.fly}
            />
          )}
        </View>
      </View>
      {!ready && (
        <CockpitLoading aircraft={aircraft} width={width} height={height} leave="the memory item" close={{ top, right: insets.right + SPACING.md, size: BAR_H - 4 }} onClose={close} />
      )}
    </View>
  );
}

// The card's line, scrolled where the window or the device's text size leaves
// it too little room, so that the buttons under it stay in reach.
function Line({ flow, at, over }: { flow: Flow; at: number; over: boolean }) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [flow, at]);
  return (
    <ScrollView ref={scroll} style={styles.scroll} alwaysBounceVertical={false}>
      <Words flow={flow} at={at} over={over} />
    </ScrollView>
  );
}

// What, the action, and what helps to do it.
function Words({ flow, at, over }: { flow: Flow; at: number; over: boolean }) {
  const card = cardOf(flow);
  const step = flow.steps[at];
  if (!step) {
    return (
      <View style={styles.line} accessibilityLiveRegion="polite">
        <Text style={styles.when}>How it begins</Text>
        <Text style={styles.action} numberOfLines={3} adjustsFontSizeToFit>{flow.cue}</Text>
        {card.callout && flow.callout !== false ? <Text style={styles.note}>Call: “{card.callout}”</Text> : null}
        {card.caution ? <Text style={styles.note} numberOfLines={2}>{card.caution}</Text> : null}
      </View>
    );
  }
  const line = lineOf(flow, step);
  const note = over && card.afterwards ? card.afterwards : [step.part, line.note].filter(Boolean).join(". ");
  return (
    <View style={styles.line} accessibilityLiveRegion="polite">
      <View style={styles.who}>
        <Text style={[styles.when, styles.grow]} numberOfLines={1}>{line.when ?? ""}</Text>
        <View style={styles.actor}>
          <Text style={styles.actorText}>{ACTOR_LABEL[line.actor]}</Text>
        </View>
      </View>
      <Text style={styles.item} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{line.item}</Text>
      <Text style={styles.action} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{line.action}</Text>
      {note ? <Text style={styles.note} numberOfLines={3}>{note}</Text> : null}
    </View>
  );
}

// A segment an action: those done, the one going on, those to come.
function Segments({ flow, playing }: { flow: Flow; playing: Set }) {
  const fill = useSharedValue(0);
  useEffect(() => {
    const whole = stepS(flow, playing.at);
    fill.set(playing.t / whole);
    if (playing.playing) fill.set(withTiming(1, { duration: (whole - playing.t) * 1000, easing: Easing.linear }));
    return () => cancelAnimation(fill);
  }, [fill, flow, playing]);
  const going = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
  return (
    <View style={styles.segments}>
      {flow.steps.map((_, i) => (
        <View key={i} style={styles.segment}>
          {i < playing.at ? <View style={[styles.done, styles.full]} /> : i === playing.at ? <Animated.View style={[styles.done, going]} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: INK.bg,
  },
  wide: {
    flexDirection: "row",
  },
  failed: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
  },
  failedText: {
    color: INK.text2,
    fontSize: 17,
    lineHeight: 23,
    textAlign: "center",
    maxWidth: 320,
  },
  bar: {
    position: "absolute",
    height: BAR_H,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  title: {
    flexShrink: 1,
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  titleText: {
    color: UI.text,
    fontSize: 15,
    fontWeight: "700",
  },
  card: {
    backgroundColor: INK.card,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    gap: SPACING.md,
  },
  sheet: {
    flex: 1,
    marginTop: -INK.cardRadius,
    borderTopLeftRadius: INK.cardRadius,
    borderTopRightRadius: INK.cardRadius,
  },
  head: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
  },
  choice: { marginLeft: -20 }, // its field's own padding: its words in line with the card's
  situation: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "600",
  },
  count: {
    color: INK.text2,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  segments: {
    flexDirection: "row",
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: INK.raised,
  },
  done: {
    height: 4,
    borderRadius: 2,
    backgroundColor: INK.sky,
  },
  full: {
    width: "100%",
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  line: {
    minHeight: 132,
    gap: 3,
  },
  who: {
    minHeight: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  grow: {
    flex: 1,
  },
  when: {
    color: INK.text2,
    fontSize: 13,
  },
  actor: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: INK.raised,
  },
  actorText: {
    color: INK.text,
    fontSize: 13,
    fontWeight: "700",
  },
  item: {
    color: INK.text2,
    fontSize: 17,
    fontWeight: "600",
  },
  action: {
    color: INK.text,
    fontSize: 25,
    lineHeight: 30,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  note: {
    color: INK.text2,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  fly: {
    flex: 1,
    marginLeft: SPACING.xs,
  },
});
