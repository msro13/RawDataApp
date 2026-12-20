// Home's page as a sheet over a picture, dragged between its heights as
// Flighty's and Apple Maps' are (decided 18 Nov 2026, the user, from
// Flighty's screenshots; DETENTS). Partly open it floats inset with its
// corners rounded, as iOS 26 draws a sheet at a partial height; full, it
// meets the screen's edges. The picture behind is the user's own, a night
// approach from the cockpit (assets/images/home-night.jpg, 14 Dec 2026; the
// cockpit at sunset from 11 Dec 2026, the game's airport before), placed so
// that its runway shows above the sheet (backdrop.ts).
//
// Partly open, a drag anywhere on the sheet moves it and its content does
// not scroll; at its highest, the content scrolls, and a pull down from its
// top moves the sheet. A tap on the grabber steps through the heights (and
// is VoiceOver's way to move it). The gesture runs on the UI thread: every
// function its callbacks call is a worklet.
//
// It opens in the middle, the runway showing above it (OPENS; 7 Dec 2026,
// the user). Low, the body's place holds `low` instead (Home's Challenge in
// one line, with its Fly button; 28 Nov 2026, the user), faded in as the
// body fades out on the way down from the middle.
//
// It moves on a transform, never on layout (18 Nov 2026, the user found
// the motion abrupt): the sheet keeps one size and slides; only a plain
// background shape under the content draws the inset and the corners, so
// nothing is laid out again while it moves, and it settles on a gentle
// spring with no bounce, carrying on a fling's speed.
//
// `maxWidth` widens the content for Home's two columns on an iPad
// (columns.ts; 8 Dec 2026, the user). Where the app draws the tab bar (the
// web, an iPad: components/tabs) the sheet stops low above it.
//
// The sheet is glass with a colour gradient over it (SheetGlass; 9 Dec
// 2026, the user), its rim a fine light edge.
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

import { HOME, HOME_SHEET } from "@/components/flightgame/theme";
import { drawsTabPill, tabPillRoom } from "@/components/tabs/pill";
import { SHEET_CONTENT, SheetHeader } from "@/components/tester/Sheet";
import { useHydrated } from "@/components/ui/useHydrated";

import AircraftSelector from "./AircraftSelector";
import { backdropFrame } from "./backdrop";
import { DETENTS, detentTops, NAMES, OPENS, rubberBand, snapIndex } from "./detents";
import SheetGlass from "./SheetGlass";

const BACKDROP = require("@/assets/images/home-night.jpg");

const INSET = 10; // the floating sheet's margin, partly open
const PILL = drawsTabPill(Platform.OS, Platform.OS === "ios" && Platform.isPad);
// iOS's sheets: no bounce, done in about half a second (Reanimated's gentle
// spring, a little longer).
const SPRING = { duration: 600, dampingRatio: 1 } as const;

// The height the sheet was left at, for the next visit to Home; the middle
// when the app opens.
let remembered = DETENTS.indexOf(OPENS);

export default function DetentSheet({
  title,
  right,
  peek,
  low,
  maxWidth,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  peek?: React.ReactNode; // under the title, shown low too (Home's greeting)
  low?: React.ReactNode; // in the body's place, shown only low
  maxWidth?: number; // the content's, in place of SHEET_CONTENT's
  children: React.ReactNode; // faded out as the sheet goes low
}) {
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated(); // the content has icons: see useHydrated
  const [{ w: pageW, h: pageH }, setPage] = useState({ w: 0, h: 0 });
  const [index, setIndex] = useState(Math.min(remembered, DETENTS.length - 1));
  const last = DETENTS.length - 1;
  // Low, the sheet shows as much above the app's tab bar (the web's, an
  // iPad's) as above an iPhone's, which iOS counts in the inset.
  const footInset = PILL ? tabPillRoom(insets.bottom) : insets.bottom;
  const { tops: restTops, full: fullTop } = detentTops(Math.max(pageH, 1), insets.top, footInset);
  const tops = useSharedValue<number[]>(restTops);
  const page = useSharedValue(pageH);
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

  // Measured (or turned): at rest where it was.
  useEffect(() => {
    if (pageH <= 0) return;
    const t = detentTops(pageH, insets.top, footInset).tops;
    tops.set(t);
    page.set(pageH);
    if (!moving.get()) pos.set(t[index]);
    // The index's own changes are animated by goTo and the gesture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageH, insets.top, footInset, tops, page, pos, moving]);

  const goTo = useCallback(
    (i: number) => {
      pos.set(withSpring(tops.get()[i], SPRING));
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
      const atFull = start.get() <= t[0] + 0.5; // at its highest
      if (!moving.get()) {
        // Full, the content scrolls; the sheet follows a pull down once the
        // content is at its top.
        if (atFull && (e.translationY <= 0 || scrollY.get() > 0.5)) return;
        moving.set(true);
        base.set(e.translationY);
        scheduleOnRN(following, true);
      }
      pos.set(rubberBand(start.get() + e.translationY - base.get(), t[0], t[t.length - 1]));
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
      const i = snapIndex(t, start.get(), pos.get(), e.velocityY);
      pos.set(withSpring(t[i], { ...SPRING, velocity: e.velocityY }));
      scheduleOnRN(settle, i);
    },
  });

  // The sheet slides on a transform; it keeps the size it has at full.
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, pos.get()) - fullTop }],
    opacity: pos.get() < 0 ? 0 : 1,
  }));
  // Partly open, its background floats inset with all its corners rounded;
  // full, edge to edge. A plain shape with nothing in it, so changing its
  // size lays out nothing else; its foot stays the inset above the page's.
  // The content is clipped to the same foot (a frame's height: the content
  // keeps its layout).
  const insetAt = (t: number[], y: number) => {
    "worklet";
    const partly = t.length > 1 ? t[1] : t[0] + 1;
    return t[0] > fullTop + 0.5 ? INSET : interpolate(y, [fullTop, partly], [0, INSET], Extrapolation.CLAMP);
  };
  const backgroundStyle = useAnimatedStyle(() => {
    const y = Math.max(0, pos.get());
    const m = insetAt(tops.get(), y);
    return {
      left: m,
      right: m,
      height: Math.max(0, page.get() - y - m),
      borderBottomLeftRadius: m * (HOME.sheetRadius / INSET),
      borderBottomRightRadius: m * (HOME.sheetRadius / INSET),
    };
  });
  // The body fades as the sheet goes from the height above low to low, so
  // only the title and the peek show there, nothing half hidden under the
  // tab bar; at every other height it shows whole.
  const bodyStyle = useAnimatedStyle(() => {
    const t = tops.get();
    const y = Math.max(0, pos.get());
    const above = t[Math.max(0, t.length - 2)];
    const low = t[t.length - 1];
    if (low - above < 1) return { opacity: 1 };
    return { opacity: interpolate(y, [above, above + 0.6 * (low - above)], [1, 0], Extrapolation.CLAMP) };
  });
  // What shows low fades in over the last of the way down, once the body
  // has gone.
  const lowStyle = useAnimatedStyle(() => {
    const t = tops.get();
    const y = Math.max(0, pos.get());
    const above = t[Math.max(0, t.length - 2)];
    const low = t[t.length - 1];
    if (low - above < 1) return { opacity: 0 };
    return { opacity: interpolate(y, [above + 0.6 * (low - above), low], [0, 1], Extrapolation.CLAMP) };
  });
  const clipStyle = useAnimatedStyle(() => {
    const y = Math.max(0, pos.get());
    const m = insetAt(tops.get(), y);
    return { height: Math.max(0, page.get() - y - m) };
  });

  const step = (dir: 1 | -1) => goTo(Math.max(0, Math.min(last, index + dir)));
  const lowNow = index === last && last > 0;
  // At a highest height below full, the sheet runs on below the page's foot
  // by that much: the content's foot is padded so it can still be scrolled
  // into view.
  const below = Math.max(0, restTops[0] - fullTop);
  const middleTop = restTops[DETENTS.indexOf(OPENS)]; // where the picture's runway shows above it
  const lightStyle = useAnimatedStyle(() => {
    const extra = Math.max(0, pos.get() - middleTop);
    return { transform: [{ translateY: extra / 2 }, { scaleY: 1 + extra / Math.max(1, middleTop) }] };
  });
  const stageStyle = useAnimatedStyle(() => {
    const y = pos.get();
    return {
      opacity: interpolate(y, [fullTop, Math.max(fullTop + 1, middleTop)], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: (y - middleTop) / 2 }],
    };
  });
  const onPageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setPage({ w: Math.round(width), h: Math.round(height) });
  };

  return (
    <View style={styles.page} onLayout={onPageLayout}>
      {pageH > 0 ? (
        <Image
          source={BACKDROP}
          style={[styles.backdrop, backdropFrame(pageW, pageH, middleTop, restTops[last])]}
          blurRadius={1.5}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : null}
      <Animated.View pointerEvents="none" style={[styles.light, { height: middleTop }, lightStyle]} />
      <View pointerEvents="none" style={[styles.scrim, { height: insets.top + 60 }]} />
      <Animated.View pointerEvents={index === 0 ? "none" : "box-none"}
        style={[{ position: "absolute", left: insets.left, right: insets.right, top: insets.top, height: middleTop - insets.top }, stageStyle]}>
        <AircraftSelector height={middleTop - insets.top} covered={!pageH || index === 0} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[styles.sheet, { top: fullTop, height: Math.max(0, pageH - fullTop) }, sheetStyle]}
          onMoveShouldSetResponderCapture={() => followingRef.current}
          onResponderTerminationRequest={() => !followingRef.current}
        >
          <Animated.View pointerEvents="none" style={[styles.background, backgroundStyle]}>
            <SheetGlass />
          </Animated.View>
          <Animated.View ref={domRef} style={[styles.clip, clipStyle]}>
            <GestureDetector gesture={native}>
              <Animated.ScrollView
                ref={scrollRef}
                scrollEnabled={index === 0}
                bounces={false}
                overScrollMode="never"
                showsVerticalScrollIndicator={index === 0}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[
                  styles.content,
                  maxWidth ? { maxWidth } : null,
                  { paddingBottom: insets.bottom + SHEET_CONTENT.tabBarRoom + below },
                ]}
              >
                <SheetHeader title={title} right={hydrated ? right : null} />
                {hydrated ? peek : null}
                <View>
                  <Animated.View style={[styles.body, bodyStyle]} pointerEvents={lowNow ? "none" : "auto"}>
                    {hydrated ? children : null}
                  </Animated.View>
                  {hydrated && low ? (
                    <Animated.View
                      style={[styles.low, lowStyle]}
                      pointerEvents={lowNow ? "box-none" : "none"}
                      accessibilityElementsHidden={!lowNow}
                      importantForAccessibility={lowNow ? "auto" : "no-hide-descendants"}
                    >
                      {low}
                    </Animated.View>
                  ) : null}
                </View>
              </Animated.ScrollView>
            </GestureDetector>
          </Animated.View>
          <Pressable
            onPress={() => goTo(index === last ? 0 : index + 1)}
            hitSlop={{ top: 8, bottom: 8, left: 24, right: 24 }}
            style={styles.grabberHit}
            accessibilityRole="adjustable"
            accessibilityLabel="Sheet height"
            accessibilityValue={{ text: NAMES[DETENTS[index]] }}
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
  },
  light: {
    position: "absolute", top: 0, left: 0, right: 0,
    [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
      "linear-gradient(180deg, rgba(33,50,73,0.12) 0%, rgba(84,108,140,0.31) 50%, rgba(3,7,13,0.62) 92%, rgba(3,7,13,0.45) 100%)",
  } as ViewStyle,
  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    ...SCRIM,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopLeftRadius: HOME.sheetRadius,
    borderTopRightRadius: HOME.sheetRadius,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  background: {
    position: "absolute",
    top: 0,
    borderTopLeftRadius: HOME.sheetRadius,
    borderTopRightRadius: HOME.sheetRadius,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME_SHEET.edge,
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
  clip: {
    overflow: "hidden",
  },
  body: {
    gap: SHEET_CONTENT.gap,
  },
  low: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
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
