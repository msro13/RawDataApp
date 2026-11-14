import { Stack } from "expo-router";

// The status bar is each route's (see app/_layout.tsx): dark on the paper
// of the approach setup; hidden in the game, where the windshield runs to
// the top edge of the screen.
export default function FlightGameLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
      }}
    >
      <Stack.Screen name="index" options={{ statusBarStyle: "dark" }} />
      <Stack.Screen name="play" options={{ statusBarHidden: true, statusBarStyle: "light", statusBarAnimation: "fade" }} />
    </Stack>
  );
}
