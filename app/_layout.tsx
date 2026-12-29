import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import React, { useEffect, useMemo } from "react";
import { Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import AccountNameSync from "@/components/account/AccountNameSync";
import AccountPhotoSync from "@/components/account/AccountPhotoSync";
import AccountProvider from "@/components/account/AccountProvider";
import ReplaySync from "@/components/community/ReplaySync";
import RankingSync from "@/components/ranking/RankingSync";
import AnimatedSplash from "@/components/splash/AnimatedSplash";
import { LookProvider, lookStyles, useBarStyle, useColorScheme } from "@/components/ui/scheme";

// Light or dark as the device is (27 Dec 2026, the user; always dark from 13
// Nov 2026 until then): components/ui/scheme.tsx for the app's own screens,
// this for the navigator's headers and backgrounds. The system's own alerts,
// menus and keyboard follow the device by themselves (userInterfaceStyle in
// app.json).
const useNavTheme = lookStyles(({ HOME }) => ({ background: HOME.backdrop, card: HOME.sheet, primary: HOME.accent, text: HOME.text }));

export default function RootLayout() {
  return (
    <LookProvider>
      <Root />
    </LookProvider>
  );
}

function Root() {
  const base = useColorScheme() === "dark" ? DarkTheme : DefaultTheme;
  const colors = useNavTheme();
  const theme = useMemo(() => ({ ...base, colors: { ...base.colors, ...colors } }), [base, colors]);
  const bar = useBarStyle();
  // The web's page waits for this on a light device (app/+html.tsx).
  useEffect(() => {
    if (Platform.OS === "web") document.documentElement.dataset.ready = "";
  }, []);
  // B612 Mono, the open cockpit font Airbus designed for its displays, used
  // by the PFD. Rendering does not wait for it: text falls back to the
  // system font for the moment it takes to load.
  useFonts({
    B612Mono: require("../assets/fonts/b612/B612Mono-Regular.ttf"),
    "B612Mono-Bold": require("../assets/fonts/b612/B612Mono-Bold.ttf"),
  });

  // The status bar is set by each route's options (react-native-screens'
  // statusBarStyle and statusBarHidden, which on iOS need
  // UIViewControllerBasedStatusBarAppearance in app.json): React Native's
  // StatusBar component did not hide it on iOS 26 (the game showed the
  // clock on TestFlight 1.5.0).
  // The splash comes alive over the app as it starts (AnimatedSplash, 8
  // Dec 2026), outside the providers so nothing holds it back.
  return (
    <View style={{ flex: 1 }}>
    <AccountProvider>
    {/* The Challenge's best, sent to the ranking while signed in; the
        username and the account's name kept in step, and the pilot's photo;
        the account's replays kept on the device. */}
    <RankingSync />
    <AccountNameSync />
    <AccountPhotoSync />
    <ReplaySync />
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ statusBarStyle: bar }} />
        {/* The tester's first launch, then the dashboard sliding up as a sheet. */}
        <Stack.Screen name="onboarding" options={{ statusBarStyle: "light", gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="(tabs)" options={{ statusBarStyle: bar, animation: "slide_from_bottom", gestureEnabled: false }} />
        {/* Modal sheets over the tabs: Setup (three steps, then the approach), the Challenge's ranking (from Home and the report; the Ranking tab shows the same boards), and a logged approach's debrief. From Profile (14 Dec 2026, the user: Profile a tab, Feedback off the tab bar): the logbook, Settings and Feedback. */}
        <Stack.Screen name="community" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="replays" options={{ presentation: "modal", statusBarStyle: bar }} />
        {/* A shared landing, from its link: over whatever is open, a flight too (23 Dec 2026). */}
        <Stack.Screen name="duel" options={{ presentation: "fullScreenModal", statusBarStyle: bar }} />
        <Stack.Screen name="setup" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="ranking" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="logbook" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="badges" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="settings" options={{ presentation: "modal", statusBarStyle: bar }} />
        {/* A computer's joystick or a paired controller, from Settings and the game's bar (23 and 25 Dec 2026). */}
        <Stack.Screen name="joystick" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="feedback" options={{ presentation: "modal", statusBarStyle: bar }} />
        {/* The Career's ladder of levels, from Home's Career card (13 Dec 2026). */}
        <Stack.Screen name="career" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="memoryitems" options={{ presentation: "modal", statusBarStyle: bar }} />
        {/* The memory items as flashcards, from Memory items (8 Dec 2026). */}
        <Stack.Screen name="flashcards" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="debrief" options={{ presentation: "modal", statusBarStyle: bar }} />
        {/* The command upgrade interview with the AI fleet manager (10 Dec 2026). */}
        <Stack.Screen name="interview" options={{ presentation: "modal", statusBarStyle: bar }} />
        {/* The A320 Systems Quiz, from Train (15 Dec 2026): ten random questions from the FCOM bank. */}
        <Stack.Screen name="systemsquiz" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="cockpitprep" options={{ presentation: "fullScreenModal", gestureEnabled: false, statusBarHidden: true }} />
        {/* The engine failure after take-off, from Train (23 Dec 2026): its page, and the flight over it. */}
        <Stack.Screen name="efato" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="efatoflight" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
        <Stack.Screen name="memoryflow" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
        {/* Signing in from Profile, a modal (the onboarding shows the same sheet itself). */}
        <Stack.Screen name="account" options={{ presentation: "modal", statusBarStyle: bar }} />
        <Stack.Screen name="tasksharing" />
        {/* The game, full screen over whatever opened it: the tabs, Setup, a
            debrief, the Memory items sheet. As a plain screen it was shown
            inside a sheet it was pushed over, with the status bar (19 Nov
            2026, the user on TestFlight: a drill from Memory items). */}
        <Stack.Screen name="flightgame" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
        <Stack.Screen name="session" options={{ gestureEnabled: false, statusBarStyle: "light" }} />
        {/* The App Store listing's privacy policy and support pages, and the terms of use. */}
        <Stack.Screen name="privacy" options={{ statusBarStyle: bar }} />
        <Stack.Screen name="support" options={{ statusBarStyle: bar }} />
        <Stack.Screen name="terms" options={{ statusBarStyle: bar }} />
      </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
    </AccountProvider>
    <AnimatedSplash />
    </View>
  );
}
