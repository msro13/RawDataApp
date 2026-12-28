import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AlwaysDark } from "@/components/ui/scheme";

// A memory item's actions shown in the 3D cockpit (components/memoryflow):
// full screen, as the engine failure practice (app/efatoflight/_layout.tsx),
// with its own safe area so that it is measured afresh as the phone turns.
export default function MemoryFlowLayout() {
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
