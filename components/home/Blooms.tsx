// Home's background, behind its sheet: colour blooms and small lights on
// black that answer the scroll (bloomField.ts says how; 23 Dec 2026, the user).
// Plain views with radial gradients, moved by transforms and opacity alone
// on the UI thread, so nothing is drawn again while they move. They move
// only with the pilot's finger and settle after it: nothing runs at rest,
// where the aircraft over them already turns. With Reduce Motion they stand
// still, as Home opens.
import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { BLOOM } from "@/components/flightgame/theme";
import { useColorScheme, useLook } from "@/components/ui/scheme";
import { gradient } from "@/components/ui/gradient";

import { BLOOMS, bloomSize, energyOf, LIGHTS, placeBloom, placeLight, travelOf, type BloomSpec, type LightSpec, type Placed } from "./bloomField";

// A bloom's light from its centre out: a bell curve, so it has no edge.
const FALL = [1, 0.93, 0.78, 0.58, 0.39, 0.23, 0.12, 0.05, 0.015, 0];
const bell = (rgb: string, shape = "circle") =>
  gradient(
    `radial-gradient(${shape} closest-side at 50% 50%, ${FALL.map((a, i) => `rgba(${rgb}, ${a}) ${Math.round((i / (FALL.length - 1)) * 100)}%`).join(", ")})`
  );

// What follows the finger, and settles about half a second after it.
const FOLLOW = { duration: 900, dampingRatio: 1 } as const;
const EDGE_H = 90; // the glow along the sheet's top

type Motion = { travel: SharedValue<number>; lag: SharedValue<number>; w: number; h: number };

const moved = (p: Placed) => {
  "worklet";
  return {
    opacity: p.opacity,
    transform: [{ translateX: p.x }, { translateY: p.y }, { scaleX: p.scaleX }, { scaleY: p.scaleY }],
  };
};

function Bloom({ spec, travel, lag, w, h }: { spec: BloomSpec } & Motion) {
  const d = bloomSize(spec, w, h);
  const style = useAnimatedStyle(() => moved(placeBloom(spec, travel.get(), lag.get(), w, h)));
  return <Animated.View style={[styles.at, { width: d, height: d, left: -d / 2, top: -d / 2 }, bell(BLOOM[spec.hue]), style]} />;
}

function Light({ spec, travel, lag, w, h }: { spec: LightSpec } & Motion) {
  const { HOME } = useLook();
  const d = spec.size;
  const style = useAnimatedStyle(() => moved(placeLight(spec, travel.get(), lag.get(), w, h)));
  return (
    <Animated.View
      style={[
        styles.at,
        { width: d, height: d, left: -d / 2, top: -d / 2, borderRadius: d / 2, backgroundColor: spec.warm ? HOME.sunlit : HOME.text },
        style,
      ]}
    />
  );
}

// `pos`: the sheet's top; `opensAt`: where it is as Home opens.
export default function Blooms({
  pos,
  scrollY,
  opensAt,
  width,
  height,
}: {
  pos: SharedValue<number>;
  scrollY: SharedValue<number>;
  opensAt: number;
  width: number;
  height: number;
}) {
  const still = useReducedMotion();
  const travel = useDerivedValue(() => (still ? 0 : travelOf(pos.get(), scrollY.get(), opensAt)));
  const behind = useDerivedValue(() => withSpring(travel.get(), FOLLOW));
  const lag = useDerivedValue(() => (still ? 0 : travel.get() - behind.get()));

  // The light comes up once, as Home first shows; softer on the light look's
  // pale page, where the same colours would be the strongest thing on it.
  const full = useColorScheme() === "light" ? 0.55 : 1;
  const lit = useSharedValue(0);
  useEffect(() => {
    lit.set(withTiming(full, { duration: 700, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
  }, [lit, full]);
  const litStyle = useAnimatedStyle(() => ({ opacity: lit.get() }));

  // The light the sheet's edge catches: with the sheet, brighter in a flick,
  // gone once it is full.
  const edgeStyle = useAnimatedStyle(() => {
    const y = Math.max(0, pos.get());
    const up = Math.min(1, y / Math.max(1, opensAt));
    return { opacity: up * (0.22 + 0.4 * energyOf(lag.get(), height)), transform: [{ translateY: y - EDGE_H / 2 }] };
  });

  const motion = { travel, lag, w: width, h: height };
  return (
    <Animated.View pointerEvents="none" style={[styles.fill, litStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {BLOOMS.map((b, i) => (
        <Bloom key={i} spec={b} {...motion} />
      ))}
      {LIGHTS.map((l, i) => (
        <Light key={i} spec={l} {...motion} />
      ))}
      <Animated.View style={[styles.edge, bell(BLOOM.azure, "ellipse"), edgeStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  at: { position: "absolute" },
  edge: { position: "absolute", top: 0, left: "18%", right: "18%", height: EDGE_H },
});
