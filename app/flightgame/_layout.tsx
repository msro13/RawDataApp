import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AlwaysDark } from "@/components/ui/scheme";

// The status bar is each route's (see app/_layout.tsx): dark on the paper
// of the approach setup; hidden in the game, where the windshield runs to
// the top edge of the screen.
//
// The game is a full-screen modal (app/_layout.tsx), and iOS takes the
// screens under a full-screen modal out of the window, the root's safe
// area provider with them: turned to landscape, the game kept the portrait
// insets it opened with (28 Nov 2026, the user's screenshot: the bar 59 pt
// down, an empty band along the foot, the PFD small and its ECAM strip
// crowded, the thrust quadrant squashed). Its own provider, inside the
// modal, is measured afresh as the phone turns.
export default function FlightGameLayout() {
  return (
    <AlwaysDark>
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
        }}
      >
        <Stack.Screen name="index" options={{ statusBarStyle: "dark" }} />
        <Stack.Screen name="play" options={{ statusBarHidden: true, statusBarStyle: "light", statusBarAnimation: "fade" }} />
      </Stack>
    </SafeAreaProvider>
    </AlwaysDark>
  );
}
