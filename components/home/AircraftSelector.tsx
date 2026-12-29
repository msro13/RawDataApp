// The aircraft on Home's head (29 Dec 2026): the one the pilot flies, live in
// 3D and turning, a swipe across it bringing the next. Its picture while the
// 3D loads, with Reduce Motion, and once the page has scrolled past it
// (`covered`), when nothing is drawn. The dots under the Challenge's button
// say which of them is on (Dots); its card further down says its name
// (Liveries.tsx).
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { DEFAULT_GAME_LIVERY, GAME_LIVERIES, LIVERY_INFO, type GameLivery } from "../aircraft/choice";
import { LIVERY_STILLS } from "../aircraft/stills";
import { setGameLivery, useGameLivery } from "../aircraft/store";
import { useColorScheme, useLook } from "../ui/scheme";
import AircraftCanvas from "./AircraftCanvas";

export const liveryName = (l: GameLivery) => `Airbus ${LIVERY_INFO[l].aircraft}, ${LIVERY_INFO[l].name}`;

function Preview({ livery }: { livery: GameLivery }) {
  const light = useColorScheme() === "light";
  const [shown, setShown] = useState<GameLivery | null>(null);
  const onFrame = useCallback(async (value: GameLivery | null) => setShown(value), []);
  return (
    <>
      {shown !== livery && <Image source={LIVERY_STILLS[livery]} resizeMode="contain" style={styles.image} />}
      <View style={[StyleSheet.absoluteFill, { opacity: shown === livery ? 1 : 0 }]}>
        <AircraftCanvas livery={livery} onFrame={onFrame} light={light} dom={{ scrollEnabled: false, style: styles.clear }} />
      </View>
    </>
  );
}

export default function AircraftSelector({ covered }: { covered: boolean }) {
  const livery = useGameLivery() ?? DEFAULT_GAME_LIVERY;
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));
  const still = useReducedMotion();
  const offset = useSharedValue(0);
  const change = useCallback((step: number) => {
    const n = GAME_LIVERIES.length;
    setGameLivery(GAME_LIVERIES[(GAME_LIVERIES.indexOf(livery) + step + n) % n]);
  }, [livery]);
  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-18, 18],
    onUpdate: e => {
      "worklet";
      if (!still) offset.set(Math.max(-80, Math.min(80, e.translationX * 0.55)));
    },
    onDeactivate: e => {
      "worklet";
      const dx = e.translationX + e.velocityX * 0.08;
      if (Math.abs(dx) >= 38) scheduleOnRN(change, dx < 0 ? 1 : -1);
    },
    onFinalize: () => {
      "worklet";
      offset.set(withSpring(0, { duration: 400, dampingRatio: 1 }));
    },
  });
  const drag = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View
        style={styles.stage}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Your aircraft"
        accessibilityValue={{ text: liveryName(livery) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => change(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      >
        <Animated.View pointerEvents="none" style={[styles.model, drag]}>
          {focused && !still && !covered ? <Preview livery={livery} /> : <Image source={LIVERY_STILLS[livery]} resizeMode="contain" style={styles.image} />}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

// Which of the aircraft is on, as a page's dots. The swipe and the cards
// change it; VoiceOver has it from the aircraft itself.
export function Dots() {
  const { SKY } = useLook();
  const livery = useGameLivery() ?? DEFAULT_GAME_LIVERY;
  return (
    <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {GAME_LIVERIES.map((l) => (
        <View key={l} style={[styles.dot, { backgroundColor: SKY.text, opacity: l === livery ? 1 : 0.4 }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignSelf: "stretch", alignItems: "center", cursor: "auto" },
  model: { width: "100%", maxWidth: 760, flex: 1, minHeight: 0 },
  clear: { flex: 1, backgroundColor: "transparent" },
  image: { position: "absolute", width: "100%", height: "100%" },
  dots: { flexDirection: "row", gap: 8, height: 8, alignItems: "center" },
  dot: { height: 7, width: 7, borderRadius: 3.5 },
});
