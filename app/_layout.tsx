import { useFonts } from "expo-font";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { Appearance, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import AccountProvider from "@/components/account/AccountProvider";
import { HOME } from "@/components/flightgame/theme";

// Always dark (decided 13 Nov 2026, the user): on a phone the whole app,
// native headers, alerts, menus and the keyboard included, whatever the
// system's setting; the screens read components/ui/scheme.ts, which is all
// the web has.
if (Platform.OS !== "web") Appearance.setColorScheme?.("dark");
const THEME = { ...DarkTheme, colors: { ...DarkTheme.colors, background: HOME.backdrop, card: HOME.sheet, primary: HOME.accent } };

export default function RootLayout() {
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
  // clock on TestFlight 1.5.0). Light everywhere: the app is always dark.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={THEME}>
      {/* Clerk's accounts on iOS; nothing on Android and the web. */}
      <AccountProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ statusBarStyle: "light" }} />
        {/* The tester's first launch, then the dashboard sliding up as a sheet. */}
        <Stack.Screen name="onboarding" options={{ statusBarStyle: "light", gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="(tabs)" options={{ statusBarStyle: "light", animation: "slide_from_bottom", gestureEnabled: false }} />
        {/* Modal sheets over the tabs: Setup (three steps, then the approach), Profile and the sign-in. */}
        <Stack.Screen name="setup" options={{ presentation: "modal", statusBarStyle: "light" }} />
        <Stack.Screen name="profile" options={{ presentation: "modal", statusBarStyle: "light" }} />
        {/* The optional sign-in (iOS), over the onboarding or Profile. */}
        <Stack.Screen name="sign-in" options={{ presentation: "modal", statusBarStyle: "light" }} />
        <Stack.Screen name="tasksharing" />
        <Stack.Screen name="flightgame" options={{ gestureEnabled: false }} />
        <Stack.Screen name="session" options={{ gestureEnabled: false, statusBarStyle: "light" }} />
        {/* The App Store listing's privacy policy and support pages. */}
        <Stack.Screen name="privacy" options={{ statusBarStyle: "light" }} />
        <Stack.Screen name="support" options={{ statusBarStyle: "light" }} />
      </Stack>
      </AccountProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
