// While the 3D cockpit loads (23 Dec 2026, the user: "Instead of showing an
// incomplete UI, show a brief loading screen … coherent with the current
// styling"): the aircraft as Home shows it, on the app's black, over a row
// of approach lights running toward it. It covers the whole cockpit, whose
// flight waits under it, and fades out onto the finished one. When it goes:
// deckReady.ts.
import React, { useEffect } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { DEFAULT_GAME_LIVERY } from "@/components/aircraft/choice";
import { LIVERY_STILLS } from "@/components/aircraft/stills";
import { useGameLivery } from "@/components/aircraft/store";
import CloseButton from "@/components/flightgame/landing/CloseButton";
import { HOME, INK, SPACING } from "@/components/flightgame/theme";

import type { Aircraft3D } from "./decks";

const STILL_SHAPE = 1440 / 732;
const LIGHTS = 9;
const RUN_MS = 1300; // one run of the lights
const TAIL = 4; // the lights still dying behind the one lit
const DIM = 0.18;

type Props = {
  aircraft: Aircraft3D;
  width: number; // the window's
  height: number;
  // Its way out, where the cockpit's own is about to be.
  close: { top: number; right: number; size: number };
  leave?: string; // what that leaves, for VoiceOver
  note?: string; // in place of its line
  onClose: () => void;
};

export default function CockpitLoading({ aircraft, width, height, close, leave = "the approach", note, onClose }: Props) {
  const livery = useGameLivery() ?? DEFAULT_GAME_LIVERY; // its aircraft is the one above
  const still = useReducedMotion();
  const run = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    run.set(withRepeat(withTiming(1, { duration: RUN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(run);
  }, [still, run]);
  // The whole width of a phone; no taller than half a phone's landscape.
  const w = Math.min(width, 560, height * 0.5 * STILL_SHAPE);
  return (
    <Animated.View exiting={FadeOut.duration(300)} style={styles.page} accessibilityViewIsModal>
      <Image source={LIVERY_STILLS[livery]} resizeMode="contain" fadeDuration={0} style={{ width: w, height: w / STILL_SHAPE }} />
      <Text style={styles.name}>Airbus {aircraft}</Text>
      <View style={styles.lights}>
        {Array.from({ length: LIGHTS }, (_, i) => <Light key={i} i={i} run={run} still={still} />)}
      </View>
      <Text style={styles.line} accessibilityLiveRegion="polite">{note ?? "Preparing the cockpit"}</Text>
      <CloseButton onPress={onClose} size={close.size} label={`Leave ${leave}`} style={{ position: "absolute", top: close.top, right: close.right }} />
    </Animated.View>
  );
}

// One light: full as the run reaches it, dying behind it.
function Light({ i, run, still }: { i: number; run: SharedValue<number>; still: boolean }) {
  const lit = useAnimatedStyle(() => {
    if (still) return { opacity: 0.6 };
    const behind = run.get() * (LIGHTS + TAIL) - i;
    const glow = behind < 0 ? Math.max(0, 1 + behind) : Math.max(0, 1 - behind / TAIL);
    return { opacity: DIM + (1 - DIM) * glow };
  });
  return <Animated.View style={[styles.light, lit]} />;
}

const styles = StyleSheet.create({
  page: {
    ...StyleSheet.absoluteFill,
    backgroundColor: HOME.backdrop,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    marginTop: SPACING.sm,
  },
  lights: {
    flexDirection: "row",
    gap: 10,
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  light: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: INK.sky,
  },
  line: {
    color: HOME.text2,
    fontSize: 15,
  },
});
