import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AlwaysDark } from "@/components/ui/scheme";

// The engine failure practice in flight: full screen, as the flight game
// (app/flightgame/_layout.tsx), with its own safe area so that it is
// measured afresh as the phone turns.
export default function EfatoFlightLayout() {
  return (
    <AlwaysDark>
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
        <Stack.Screen name="index" options={{ statusBarHidden: true, statusBarStyle: "light", statusBarAnimation: "fade" }} />
      </Stack>
    </SafeAreaProvider>
    </AlwaysDark>
  );
}
