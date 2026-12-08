// The splash comes alive (decided 8 Dec 2026, the user; the choreography in
// timeline.ts). Over the native splash (expo-splash-screen: the icon's
// rounded square, SPLASH_SIZE points, centred on the backdrop) the same
// picture is put together from its layers (cut by scripts/icon/splash.py):
// once they have loaded, the native splash is hidden under them, the
// pieces pull away and spring back into place, lit, over a colourful halo,
// and the splash fades into the app. A tap ends it; with Reduce Motion on
// it only fades. The app renders underneath meanwhile.
//
// On the web, where there is no native splash, it plays only when asked:
// `splash=1` on the address, or `splash=<ms>` to hold it at that moment
// (to look at a frame).
import * as Haptics from "expo-haptics";
import * as SplashScreen from "expo-splash-screen";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, type ImageSourcePropType, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { HOME } from "@/components/flightgame/theme";
import { useHydrated } from "@/components/ui/useHydrated";

import { GLOW_RECTS, HALO_RECT, ICON_UNITS, PIVOT, RECTS } from "./layers.data";
import {
  AWAY,
  away,
  bank,
  clamp01,
  glintOpacity,
  glintX,
  glow,
  haloOpacity,
  haloScale,
  iconScale,
  type Piece,
  pitch,
  SKIP_MS,
  SPLASH_CORNER,
  SPLASH_MS,
  SPLASH_SIZE,
  splashOpacity,
  stillOpacity,
  type Tap,
  taps,
} from "./timeline";

// Keep the native splash up until the layers are ready to take over from
// it (expo-router would hide it after the first render).
SplashScreen.preventAutoHideAsync().catch(() => {});

const IMG = {
  still: require("@/assets/images/icon.png"),
  sphere: require("@/assets/images/splash/sphere.jpg"),
  bar: require("@/assets/images/splash/bar.png"),
  glass: require("@/assets/images/splash/glass.png"),
  wingL: require("@/assets/images/splash/wingL.png"),
  wingR: require("@/assets/images/splash/wingR.png"),
  square: require("@/assets/images/splash/square.png"),
  track: require("@/assets/images/splash/track.png"),
  bird: require("@/assets/images/splash/bird.png"),
  glowBar: require("@/assets/images/splash/glow-bar.png"),
  glowWingL: require("@/assets/images/splash/glow-wingL.png"),
  glowWingR: require("@/assets/images/splash/glow-wingR.png"),
  glowSquare: require("@/assets/images/splash/glow-square.png"),
  glowTrack: require("@/assets/images/splash/glow-track.png"),
  glowBird: require("@/assets/images/splash/glow-bird.png"),
  halo: require("@/assets/images/splash/halo.png"),
  glint: require("@/assets/images/splash/glint.png"),
} as const;
const IMAGE_COUNT = Object.keys(IMG).length;

// Points per icon unit, and the sphere's pivot from the icon's middle.
const K = SPLASH_SIZE / ICON_UNITS;
const PIVOT_DX = (PIVOT.x - ICON_UNITS / 2) * K;
const PIVOT_DY = (PIVOT.y - ICON_UNITS / 2) * K;
// The native splash stays up at most this long waiting for the layers.
const LOAD_TIMEOUT_MS = 1500;

type Rect = readonly [number, number, number, number];
const place = ([x0, y0, x1, y1]: Rect) => ({
  position: "absolute" as const,
  left: x0 * K,
  top: y0 * K,
  width: (x1 - x0) * K,
  height: (y1 - y0) * K,
});

// What the address asks for on the web: nothing, play, or hold at a moment.
function webRequest(): { hold?: number } | null {
  if (typeof window === "undefined") return null;
  const v = new URLSearchParams(window.location.search).get("splash");
  if (v === null) return null;
  const ms = Number(v);
  return v !== "1" && Number.isFinite(ms) ? { hold: Math.max(0, Math.min(SPLASH_MS, ms)) } : {};
}

function feel(tap: Tap) {
  const done = () => {};
  if (tap === "tick") Haptics.selectionAsync().catch(done);
  else {
    const { Light, Medium, Heavy } = Haptics.ImpactFeedbackStyle;
    Haptics.impactAsync(tap === "light" ? Light : tap === "medium" ? Medium : Heavy).catch(done);
  }
}

export default function AnimatedSplash() {
  // Native: always; the web asks its address once it is in a browser (the
  // static render has none).
  const hydrated = useHydrated();
  const [done, setDone] = useState(false);
  const finish = useCallback(() => setDone(true), []);
  const request = Platform.OS !== "web" ? {} : hydrated ? webRequest() : null;
  if (done || !request) return null;
  return <Splash hold={request.hold} onDone={finish} />;
}

function Splash({ hold, onDone }: { hold?: number; onDone: () => void }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(hold ?? 0);
  const exit = useSharedValue(0);
  // Every layer loaded (or the wait given up), and a tap's skip.
  const [ready, setReady] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const loaded = useRef(0);

  const onLoad = useCallback(() => {
    loaded.current += 1;
    if (loaded.current >= IMAGE_COUNT) setReady(true);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, []);

  // The native splash hands over to the layers, which start moving a frame
  // later, with the phone's taps as the pieces land (cancelled by a skip).
  useEffect(() => {
    if (!ready || skipped) return;
    SplashScreen.hideAsync().catch(() => {});
    if (hold !== undefined) return;
    let taps_: ReturnType<typeof setTimeout>[] = [];
    const frame = requestAnimationFrame(() => {
      if (reduce) {
        exit.set(withDelay(300, withTiming(1, { duration: 400 }, (f) => f && scheduleOnRN(onDone))));
        return;
      }
      t.set(withTiming(SPLASH_MS, { duration: SPLASH_MS, easing: Easing.linear }, (f) => f && scheduleOnRN(onDone)));
      if (Platform.OS !== "web") taps_ = taps().map(({ at, tap }) => setTimeout(() => feel(tap), at));
    });
    return () => {
      cancelAnimationFrame(frame);
      taps_.forEach(clearTimeout);
    };
  }, [ready, skipped, hold, reduce, t, exit, onDone]);

  const skip = useCallback(() => {
    if (hold !== undefined || !ready) return;
    setSkipped(true);
    exit.set(withTiming(1, { duration: SKIP_MS }, (f) => f && scheduleOnRN(onDone)));
  }, [hold, ready, exit, onDone]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: splashOpacity(t.value) * (1 - exit.value) }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity(t.value),
    transform: [{ scale: haloScale(t.value) }],
  }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconScale(t.value) }] }));
  // The sphere and its bar under the glass, the track index and the bird
  // over it: both bank and pitch together.
  const sphereStyle = useWorldStyle(t);
  const overGlassStyle = useWorldStyle(t);
  const stillStyle = useAnimatedStyle(() => ({ opacity: stillOpacity(t.value) }));
  const glintStyle = useAnimatedStyle(() => ({
    opacity: 0.85 * glintOpacity(t.value),
    transform: [{ translateX: glintX(t.value) * SPLASH_SIZE }, { rotate: "22deg" }],
  }));

  const img = (source: ImageSourcePropType, rect: Rect) => (
    <Image source={source} style={place(rect)} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
  );

  return (
    <Animated.View style={[styles.root, rootStyle]}>
      <Pressable style={styles.fill} onPress={skip} accessibilityLabel="Fly the Bus" accessibilityHint="Tap to skip" />
      <View style={styles.frame} pointerEvents="none">
        <Animated.View style={[place(HALO_RECT), haloStyle]}>
          <Image source={IMG.halo} style={styles.image} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
        </Animated.View>
        <Animated.View style={[styles.icon, iconStyle]}>
          <Animated.View style={[styles.fill, sphereStyle]}>
            {img(IMG.sphere, RECTS.sphere)}
            <Lit t={t} piece="bar" source={IMG.glowBar} rect={GLOW_RECTS.bar} onLoad={onLoad} />
            {img(IMG.bar, RECTS.bar)}
          </Animated.View>
          {img(IMG.glass, RECTS.glass)}
          <Animated.View style={[styles.fill, overGlassStyle]}>
            <Moving t={t} piece="track" onLoad={onLoad}>
              {[IMG.glowTrack, GLOW_RECTS.track]}
              {[IMG.track, RECTS.track]}
            </Moving>
            <Moving t={t} piece="bird" onLoad={onLoad}>
              {[IMG.glowBird, GLOW_RECTS.bird]}
              {[IMG.bird, RECTS.bird]}
            </Moving>
          </Animated.View>
          <Moving t={t} piece="wings" side={-1} onLoad={onLoad}>
            {[IMG.glowWingL, GLOW_RECTS.wingL]}
            {[IMG.wingL, RECTS.wingL]}
          </Moving>
          <Moving t={t} piece="wings" side={1} onLoad={onLoad}>
            {[IMG.glowWingR, GLOW_RECTS.wingR]}
            {[IMG.wingR, RECTS.wingR]}
          </Moving>
          <Moving t={t} piece="square" onLoad={onLoad}>
            {[IMG.glowSquare, GLOW_RECTS.square]}
            {[IMG.square, RECTS.square]}
          </Moving>
          <Animated.View style={[styles.glint, glintStyle]}>
            <Image source={IMG.glint} style={styles.image} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
          </Animated.View>
          <Animated.View style={[styles.fill, stillStyle]}>
            <Image source={IMG.still} style={styles.image} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
          </Animated.View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

// The sphere banks and pitches about the aircraft symbol (the centre
// square).
function useWorldStyle(t: SharedValue<number>) {
  return useAnimatedStyle(() => ({
    transform: [
      { translateY: pitch(t.value) * SPLASH_SIZE },
      { translateX: PIVOT_DX },
      { translateY: PIVOT_DY },
      { rotate: `${bank(t.value)}deg` },
      { translateX: -PIVOT_DX },
      { translateY: -PIVOT_DY },
    ],
  }));
}

// A glow that flashes as its piece lands (the bar's as the wings come level).
function Lit({
  t,
  piece,
  source,
  rect,
  onLoad,
}: {
  t: SharedValue<number>;
  piece: Piece | "bar";
  source: ImageSourcePropType;
  rect: Rect;
  onLoad: () => void;
}) {
  const style = useAnimatedStyle(() => ({ opacity: glow(t.value, piece) }));
  return (
    <Animated.View style={[place(rect), style]}>
      <Image source={source} style={styles.image} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
    </Animated.View>
  );
}

// A piece and its glow, moving together: away and back (timeline.ts).
// `side`: the wing's, -1 left, 1 right.
function Moving({
  t,
  piece,
  side = 0,
  onLoad,
  children,
}: {
  t: SharedValue<number>;
  piece: Piece;
  side?: number;
  onLoad: () => void;
  children: [[ImageSourcePropType, Rect], [ImageSourcePropType, Rect]];
}) {
  const [[glowSource, glowRect], [source, rect]] = children;
  // Scaled about the piece's own middle (from the icon's).
  const cx = ((rect[0] + rect[2]) / 2) * K - SPLASH_SIZE / 2;
  const cy = ((rect[1] + rect[3]) / 2) * K - SPLASH_SIZE / 2;
  const style = useAnimatedStyle(() => {
    const p = away(t.value, piece);
    const fade = clamp01(1 - p);
    if (piece === "wings") return { transform: [{ translateX: side * AWAY.wing * p * SPLASH_SIZE }] };
    if (piece === "square") {
      const s = 1 - (1 - AWAY.squareScale) * p;
      return { opacity: clamp01(1 - 1.2 * p), transform: [{ translateX: cx }, { translateY: cy }, { scale: s }, { translateX: -cx }, { translateY: -cy }] };
    }
    if (piece === "track") return { opacity: fade, transform: [{ translateY: -AWAY.track * p * SPLASH_SIZE }] };
    const s = 1 - AWAY.birdScale * p;
    return {
      opacity: fade,
      transform: [
        { translateY: AWAY.bird * p * SPLASH_SIZE },
        { translateX: cx },
        { translateY: cy },
        { scale: s },
        { translateX: -cx },
        { translateY: -cy },
      ],
    };
  });
  const lit = useAnimatedStyle(() => ({ opacity: glow(t.value, piece) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Animated.View style={[place(glowRect), lit]}>
        <Image source={glowSource} style={styles.image} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
      </Animated.View>
      <Image source={source} style={place(rect)} resizeMode="stretch" fadeDuration={0} onLoad={onLoad} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: HOME.backdrop,
    alignItems: "center",
    justifyContent: "center",
  },
  fill: StyleSheet.absoluteFill,
  // An image filling its box: sized, or the web draws it at its own size.
  image: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" },
  frame: { width: SPLASH_SIZE, height: SPLASH_SIZE },
  icon: {
    ...StyleSheet.absoluteFill,
    borderRadius: SPLASH_SIZE * SPLASH_CORNER,
    overflow: "hidden",
  },
  glint: {
    position: "absolute",
    width: SPLASH_SIZE * 0.42,
    height: SPLASH_SIZE * 1.9,
    left: -SPLASH_SIZE * 0.21,
    top: -SPLASH_SIZE * 0.45,
  },
});
