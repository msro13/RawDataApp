// Home's page as a sheet over a picture, dragged between three heights as
// Flighty's and Apple Maps' are (decided 18 Nov 2026, the user, from
// Flighty's screenshots): full, half and low. Partly open it floats inset
// with its corners rounded, as iOS 26 draws a sheet at a partial height;
// full, it meets the screen's edges. The picture behind is the game's own
// airport on short final (assets/images/home-backdrop.jpg, rendered from
// outside/three).
//
// Partly open, a drag anywhere on the sheet moves it and its content does
// not scroll; full, the content scrolls, and a pull down from its top
// moves the sheet. A tap on the grabber steps through the heights (and is
// VoiceOver's way to move it). The gesture runs on the UI thread: every
// function its callbacks call is a worklet.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { GestureDetector, useNativeGesture, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  scrollTo,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME, SPACING } from "@/components/flightgame/theme";
import { SHEET_CONTENT, SheetHeader } from "@/components/tester/Sheet";
import { useHydrated } from "@/components/ui/useHydrated";

const BACKDROP = require("@/assets/images/home-backdrop.jpg");

export const FULL = 0;
export const HALF = 1;
export const LOW = 2;
const HALF_AT = 0.44; // of the page's height, the sheet's top
const LOW_SHOWS = 250; // pt of the sheet left showing, low (its title and first line, the tab bar)
const INSET = 10; // the floating sheet's margin, partly open
const FLING_S = 0.18; // how far ahead a fling's speed carries the choice of height

// The heights, from the page's height and its insets: the sheet's top, pt.
export function detentTops(pageH: number, topInset: number, bottomInset: number): [number, number, number] {
  const full = topInset + SPACING.sm;
  const low = Math.max(full, pageH - LOW_SHOWS - bottomInset);
  const half = Math.min(low, Math.max(full, Math.round(pageH * HALF_AT)));
  return [full, half, low];
}

// The height a drag ends at: the nearest to where its speed carries it.
export function snapIndex(tops: readonly number[], y: number, velocityY: number): number {
  "worklet";
  const aim = y + velocityY * FLING_S;
  let best = 0;
  for (let i = 1; i < tops.length; i++) {
    if (Math.abs(tops[i] - aim) < Math.abs(tops[best] - aim)) best = i;
  }
  return best;
}

// Past the full or the low height the sheet follows a drag less and less.
export function rubberBand(y: number, top: number, bottom: number): number {
  "worklet";
  if (y < top) return top - Math.sqrt(top - y) * 4;
  if (y > bottom) return bottom + Math.sqrt(y - bottom) * 4;
  return y;
}

// The height the sheet was left at, for the next visit to Home.
let remembered = FULL;

export default function DetentSheet({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated(); // the content has icons: see useHydrated
  const [pageH, setPageH] = useState(0);
  const [index, setIndex] = useState(remembered);
  const tops = useSharedValue<number[]>([0, 0, 0]);
  const pos = useSharedValue(-1); // the sheet's top; −1 before the page is measured
  const start = useSharedValue(0);
  const base = useSharedValue(0); // the drag's translation when the sheet began to follow it
  const moving = useSharedValue(false);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollOffset(scrollRef);

  const settle = useCallback((i: number) => {
    remembered = i;
    setIndex(i);
  }, []);
  // While the sheet follows a drag it takes the touch, so a button the drag
  // began on lets it go without being pressed (the phone's gesture handler
  // cancels it too). The web presses on the DOM's click, which follows the
  // release over the button the sheet carried along: a click after a drag
  // is swallowed, until the next press.
  const followingRef = useRef(false);
  const draggedRef = useRef(false);
  const following = useCallback((on: boolean) => {
    followingRef.current = on;
    if (on) draggedRef.current = true;
  }, []);
  const domRef = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    const el = domRef.current as unknown as HTMLElement | null;
    if (Platform.OS !== "web" || !el?.addEventListener) return;
    const down = () => {
      draggedRef.current = false;
    };
    const click = (e: Event) => {
      if (!draggedRef.current) return;
      e.stopPropagation();
      e.preventDefault();
    };
    el.addEventListener("pointerdown", down, true);
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("click", click, true);
    };
  }, []);

  useEffect(() => {
    if (pageH <= 0) return;
    const t = detentTops(pageH, insets.top, insets.bottom);
    tops.set(t);
    pos.set(t[index]);
  }, [pageH, insets.top, insets.bottom, index, tops, pos]);

  const goTo = useCallback(
    (i: number) => {
      const t = tops.get();
      pos.set(withSpring(t[i], { damping: 32, stiffness: 320 }));
      settle(i);
    },
    [tops, pos, settle]
  );

  const native = useNativeGesture({});
  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-20, 20],
    simultaneousWith: native,
    onBegin: () => {
      "worklet";
      start.set(pos.get());
      moving.set(false);
      base.set(0);
    },
    onUpdate: (e: { translationY: number }) => {
      "worklet";
      const t = tops.get();
      const atFull = start.get() <= t[FULL] + 0.5;
      if (!moving.get()) {
        // Full, the content scrolls; the sheet follows a pull down once the
        // content is at its top.
        if (atFull && (e.translationY <= 0 || scrollY.get() > 0.5)) return;
        moving.set(true);
        base.set(e.translationY);
        scheduleOnRN(following, true);
      }
      pos.set(rubberBand(start.get() + e.translationY - base.get(), t[FULL], t[LOW]));
      if (atFull) scrollTo(scrollRef, 0, 0, false);
    },
    onFinalize: () => {
      "worklet";
      scheduleOnRN(following, false);
    },
    onDeactivate: (e: { velocityY: number }) => {
      "worklet";
      if (!moving.get()) return;
      moving.set(false);
      const t = tops.get();
      const i = snapIndex(t, pos.get(), e.velocityY);
      pos.set(withSpring(t[i], { damping: 32, stiffness: 320, velocity: e.velocityY }));
      scheduleOnRN(settle, i);
    },
  });

  // Partly open, inset with all its corners rounded; full, edge to edge.
  const sheetStyle = useAnimatedStyle(() => {
    const t = tops.get();
    const y = pos.get();
    const m = interpolate(y, [t[FULL], t[HALF]], [0, INSET], Extrapolation.CLAMP);
    return {
      top: y,
      left: m,
      right: m,
      bottom: m,
      borderBottomLeftRadius: m * (HOME.sheetRadius / INSET),
      borderBottomRightRadius: m * (HOME.sheetRadius / INSET),
      opacity: y < 0 ? 0 : 1,
    };
  });

  const step = (dir: 1 | -1) => goTo(Math.max(FULL, Math.min(LOW, index + dir)));

  return (
    <View style={styles.page} onLayout={(e: LayoutChangeEvent) => setPageH(Math.round(e.nativeEvent.layout.height))}>
      {/* The web sizes an image to its file unless told otherwise. */}
      <Image source={BACKDROP} style={styles.backdrop} resizeMode="cover" accessibilityIgnoresInvertColors />
      <View pointerEvents="none" style={[styles.scrim, { height: insets.top + 60 }]} />
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[styles.sheet, sheetStyle]}
          onMoveShouldSetResponderCapture={() => followingRef.current}
          onResponderTerminationRequest={() => !followingRef.current}
        >
          <View ref={domRef} style={styles.fill}>
            <GestureDetector gesture={native}>
              <Animated.ScrollView
                ref={scrollRef}
                scrollEnabled={index === FULL}
                bounces={false}
                overScrollMode="never"
                showsVerticalScrollIndicator={index === FULL}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SHEET_CONTENT.tabBarRoom }]}
              >
                <SheetHeader title={title} right={hydrated ? right : null} />
                {hydrated ? children : null}
              </Animated.ScrollView>
            </GestureDetector>
          </View>
          <Pressable
            onPress={() => goTo(index === LOW ? FULL : index + 1)}
            hitSlop={{ top: 8, bottom: 8, left: 24, right: 24 }}
            style={styles.grabberHit}
            accessibilityRole="adjustable"
            accessibilityLabel="Sheet height"
            accessibilityValue={{ text: index === FULL ? "Full" : index === HALF ? "Half" : "Low" }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? -1 : 1)}
          >
            <View style={styles.grabber} />
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// A dark wash under the status bar, so its white text reads on the sky.
const SCRIM = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: HOME.backdrop,
    overflow: "hidden",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    ...SCRIM,
  },
  sheet: {
    position: "absolute",
    backgroundColor: HOME.sheet,
    borderTopLeftRadius: HOME.sheetRadius,
    borderTopRightRadius: HOME.sheetRadius,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  content: {
    paddingHorizontal: SHEET_CONTENT.paddingHorizontal,
    paddingTop: SHEET_CONTENT.paddingTop,
    gap: SHEET_CONTENT.gap,
    width: "100%",
    maxWidth: SHEET_CONTENT.maxWidth,
    alignSelf: "center",
  },
  fill: {
    flex: 1,
  },
  grabberHit: {
    position: "absolute",
    top: 0,
    alignSelf: "center",
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: HOME.grabber,
  },
});
