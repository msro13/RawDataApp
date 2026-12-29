// A page of the app's menus, as Apple's own are (29 Dec 2026, the user, from
// their screenshots of Apple Games and Apple Support): its large title over
// its cards, scrolling together under the status bar; once the title has
// gone, its name small in the middle of the bar, the page fading out behind
// it. A tab's title shares its line with the pilot's photo or a round
// button (`right`) and the page keeps clear of the floating tab bar.
// `modal`: a sheet over a tab, its round close button at the top right,
// staying put (`onClose`); `onBack`, for a page opened from another sheet, a
// back button at the top left.
// `eyebrow`: a line over the title saying what the page belongs to.
// `intro`: the page's sentence under the title.
// `hero`: what fills the page's head behind and under the title (Home's),
// from the top of the screen.
// `fill`: the content grows to the page's height, so a child with flex can
// place things down it (the sign-in sheet's buttons).
// `scrollRef`: the page's ScrollView, for a page that moves its reader back
// to the top (the A320 Systems Quiz's next question and its score).
import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { alpha, SPACING } from "@/components/flightgame/theme";
import { TAB_BAR_ROOM } from "@/components/tabs/pill";
import { RoundButton } from "@/components/ui/Buttons";
import { gradient } from "@/components/ui/gradient";
import { lookStyles } from "@/components/ui/scheme";
import { useHydrated } from "@/components/ui/useHydrated";

// Under the last card the tab bar floats: an iPhone counts its own in the
// safe area's bottom inset; the app's pill (the web's and an iPad's,
// components/tabs) is drawn over the page, within TAB_BAR_ROOM.

type SheetProps = {
  title: string;
  eyebrow?: string;
  intro?: string;
  right?: React.ReactNode;
  hero?: (scrollY: SharedValue<number>) => React.ReactNode;
  maxWidth?: number;
  fill?: boolean;
  scrollRef?: React.Ref<React.ComponentRef<typeof Animated.ScrollView>>;
  children: React.ReactNode;
} & ({ modal: true; onClose: () => void; onBack?: () => void } | { modal?: false; onClose?: undefined; onBack?: undefined });

const BAR = 52; // the bar's height under the status bar

export default function Sheet({ title, eyebrow, intro, right, hero, maxWidth, modal, onClose, onBack, fill, scrollRef, children }: SheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated(); // the content has icons: see useHydrated
  // An iOS modal sheet starts below the status bar; elsewhere a modal is
  // the whole screen.
  const top = modal && Platform.OS === "ios" ? SPACING.sm : Math.max(insets.top, modal ? SPACING.sm : 0);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });
  // The large title's foot, from the content's top: past it the small one shows.
  const gone = (modal ? BAR : 0) + (eyebrow ? 22 : 0) + 34;
  // Once the page is live: what the web's static page was given stays
  // otherwise, and it knows no window.
  const width = hydrated && maxWidth ? { maxWidth } : null;
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [modal ? 4 : gone - 30, modal ? 24 : gone - 6], [0, 1], Extrapolation.CLAMP) }));
  const nameStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [gone - 12, gone + 4], [0, 1], Extrapolation.CLAMP) }));
  return (
    <View style={styles.page}>
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        scrollIndicatorInsets={{ top: top + (modal ? BAR : 0) }}
        contentContainerStyle={[fill && styles.fill, { paddingBottom: insets.bottom + (modal ? SPACING.xl : TAB_BAR_ROOM) }]}
      >
        {hero ? <View style={styles.hero}>{hydrated ? hero(scrollY) : null}</View> : null}
        <View style={[styles.content, width, fill && styles.fill, { paddingTop: top + (modal ? BAR : SPACING.sm) }, hero ? styles.overHero : null]} pointerEvents="box-none">
          <View style={styles.header}>
            <View style={styles.titles}>
              {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
              <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} accessibilityRole="header">
                {title}
              </Text>
            </View>
            {right && hydrated ? <View style={styles.right}>{right}</View> : null}
          </View>
          {intro ? <Text style={styles.intro}>{intro}</Text> : null}
          {hero ? null : hydrated ? children : null}
        </View>
        {hero ? <View style={[styles.content, width]}>{hydrated ? children : null}</View> : null}
      </Animated.ScrollView>
      <View style={[styles.bar, { height: top + BAR }]} pointerEvents="box-none">
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fade, barStyle]} />
        <Animated.View pointerEvents="none" style={[styles.name, { top }, nameStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.nameText} numberOfLines={1}>
            {title}
          </Text>
        </Animated.View>
        {modal && hydrated ? (
          <View style={[styles.buttons, { top }]} pointerEvents="box-none">
            {onBack ? <RoundButton glass icon="chevron-left" label="Back" size={44} onPress={onBack} /> : <View />}
            <RoundButton glass icon="close" label="Close" size={44} onPress={onClose} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: HOME.backdrop,
  },
  hero: {
    position: "relative",
  },
  // The title's line over the hero, which starts at the top of the screen.
  overHero: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    marginHorizontal: "auto",
  },
  content: {
    paddingHorizontal: INK.margin,
    gap: SPACING.md,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  fill: {
    flexGrow: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: SPACING.md,
    minHeight: 48,
    marginBottom: SPACING.xs,
  },
  titles: {
    flex: 1,
  },
  eyebrow: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 20,
  },
  title: {
    color: HOME.text,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
    lineHeight: 42,
  },
  intro: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    marginTop: -SPACING.xs,
  },
  right: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  bar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  fade: {
    ...gradient(`linear-gradient(180deg, ${alpha(HOME.backdrop, 0.96)} 0%, ${alpha(HOME.backdrop, 0.86)} 62%, ${alpha(HOME.backdrop, 0)} 100%)`),
    bottom: -SPACING.lg,
  },
  name: {
    position: "absolute",
    left: 72,
    right: 72,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  nameText: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  buttons: {
    position: "absolute",
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: "row",
    justifyContent: "space-between",
  },
}));
