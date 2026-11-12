import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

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
  // clock on TestFlight 1.5.0). Dark text on the paper screens, light on the
  // dark ones, the system's on Task Sharing, which follows its appearance.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ statusBarStyle: "light" }} />
        {/* The tester's first launch, then the dashboard sliding up as a sheet. */}
        <Stack.Screen name="onboarding" options={{ statusBarStyle: "light", gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="(tabs)" options={{ statusBarStyle: "light", animation: "slide_from_bottom", gestureEnabled: false }} />
        <Stack.Screen name="menu" options={{ statusBarStyle: "dark" }} />
        <Stack.Screen name="tasksharing" />
        <Stack.Screen name="flightgame" options={{ gestureEnabled: false }} />
        <Stack.Screen name="session" options={{ gestureEnabled: false, statusBarStyle: "light" }} />
        {/* The App Store listing's privacy policy and support pages. */}
        <Stack.Screen name="privacy" options={{ statusBarStyle: "light" }} />
        <Stack.Screen name="support" options={{ statusBarStyle: "light" }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
