import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { DEFAULT_GAME_AIRCRAFT, GAME_AIRCRAFT, type GameAircraft } from "../aircraft/choice";
import { setGameAircraft, useGameAircraft } from "../aircraft/store";
import AircraftCanvas from "./AircraftCanvas";

const stills = {
  A320: require("@/assets/images/home-a320.webp"),
  A350: require("@/assets/images/home-a350.webp"),
};

function Preview({ aircraft }: { aircraft: GameAircraft }) {
  const [shown, setShown] = useState<GameAircraft | null>(null);
  const onFrame = useCallback(async (value: GameAircraft | null) => setShown(value), []);
  return (
    <>
      {shown !== aircraft && <Image source={stills[aircraft]} resizeMode="contain" style={styles.image} />}
      <View style={[StyleSheet.absoluteFill, { opacity: shown === aircraft ? 1 : 0 }]}>
        <AircraftCanvas aircraft={aircraft} onFrame={onFrame} dom={{ scrollEnabled: false, style: styles.clear }} />
      </View>
    </>
  );
}

export default function AircraftSelector({ height, covered }: { height: number; covered: boolean }) {
  const aircraft = useGameAircraft() ?? DEFAULT_GAME_AIRCRAFT;
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));
  const still = useReducedMotion();
  const offset = useSharedValue(0);
  const change = useCallback((step: number) => {
    const n = GAME_AIRCRAFT.length;
    setGameAircraft(GAME_AIRCRAFT[(GAME_AIRCRAFT.indexOf(aircraft) + step + n) % n]);
  }, [aircraft]);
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
          {focused && !still ? <Preview aircraft={aircraft} /> : <Image source={stills[aircraft]} resizeMode="contain" style={styles.image} />}
        </Animated.View>
        <View style={styles.controls}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous aircraft" style={styles.arrow} onPress={() => change(-1)}>
            <MaterialIcons name="chevron-left" color="white" size={24} />
          </Pressable>
          <View style={styles.label}>
            <Text accessibilityLiveRegion="polite" style={styles.name}>Airbus {aircraft}</Text>
            <View style={styles.pages}>{GAME_AIRCRAFT.map(a => <View key={a} style={[styles.dot, a === aircraft && styles.active]} />)}</View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Next aircraft" style={styles.arrow} onPress={() => change(1)}>
            <MaterialIcons name="chevron-right" color="white" size={24} />
          </Pressable>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  selector: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  model: { width: "100%", maxWidth: 720, flex: 1, minHeight: 0 },
  clear: { flex: 1, backgroundColor: "transparent" },
  image: { position: "absolute", width: "100%", height: "100%" },
  controls: { flexDirection: "row", alignItems: "center", height: 44, marginBottom: 6 },
  arrow: { width: 50, height: 44, alignItems: "center", justifyContent: "center" },
  label: { alignItems: "center", gap: 7, minWidth: 116 },
  name: { color: "white", fontSize: 19, fontWeight: "600" },
  pages: { flexDirection: "row", gap: 5 },
  dot: { height: 5, width: 5, borderRadius: 3, backgroundColor: "#ffffff66" },
  active: { width: 15, backgroundColor: "white" },
});
