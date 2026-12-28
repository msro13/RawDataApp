import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { DEFAULT_GAME_LIVERY, GAME_LIVERIES, LIVERY_INFO, type GameLivery } from "../aircraft/choice";
import { LIVERY_STILLS } from "../aircraft/stills";
import { setGameLivery, useGameLivery } from "../aircraft/store";
import { RoundButton } from "../ui/Ink";
import { lookStyles, useColorScheme } from "../ui/scheme";
import AircraftCanvas from "./AircraftCanvas";

function Preview({ livery }: { livery: GameLivery }) {
  const styles = useStyles();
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

export default function AircraftSelector({ height, covered }: { height: number; covered: boolean }) {
  const styles = useStyles();
  const livery = useGameLivery() ?? DEFAULT_GAME_LIVERY;
  const { aircraft, name } = LIVERY_INFO[livery];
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
  if (covered || height < 42) return null;
  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.selector, { height }]}>
        <Animated.View pointerEvents="none" style={[styles.model, height < 150 && { maxWidth: 250 }, drag]}>
          {focused && !still ? <Preview livery={livery} /> : <Image source={LIVERY_STILLS[livery]} resizeMode="contain" style={styles.image} />}
        </Animated.View>
        <View style={styles.controls}>
          <RoundButton bare icon="chevron-left" label="Previous aircraft" size={44} iconSize={20} onPress={() => change(-1)} style={styles.arrow} />
          <View style={styles.label}>
            <Text accessibilityLiveRegion="polite" numberOfLines={1} style={styles.name}>Airbus {aircraft}<Text style={styles.airline}>{`  ${name}`}</Text></Text>
            <View style={styles.pages}>
              {GAME_LIVERIES.map(l => <View key={l} style={[styles.dot, l === livery && styles.active]} />)}
              {aircraft === "A350" && <Text style={styles.modelNote}>A320-based model</Text>}
            </View>
          </View>
          <RoundButton bare icon="chevron-right" label="Next aircraft" size={44} iconSize={20} onPress={() => change(1)} style={styles.arrow} />
        </View>
      </View>
    </GestureDetector>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  selector: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  model: { width: "100%", maxWidth: 720, flex: 1, minHeight: 0 },
  clear: { flex: 1, backgroundColor: "transparent" },
  image: { position: "absolute", width: "100%", height: "100%" },
  controls: { flexDirection: "row", alignItems: "center", height: 44, marginBottom: 6 },
  arrow: { marginHorizontal: 3 },
  label: { alignItems: "center", gap: 7, width: 204 },
  name: { color: INK.text, fontSize: 19, fontWeight: "600" },
  airline: { color: INK.text2, fontWeight: "400" },
  pages: { flexDirection: "row", gap: 5, alignItems: "center" },
  modelNote: { color: INK.text2, fontSize: 12, marginLeft: 4 },
  dot: { height: 5, width: 5, borderRadius: 3, backgroundColor: INK.text3 },
  active: { width: 15, backgroundColor: INK.text },
}));
