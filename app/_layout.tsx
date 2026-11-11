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

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="menu" />
        <Stack.Screen name="tasksharing" />
        <Stack.Screen name="flightgame" options={{ gestureEnabled: false }} />
        <Stack.Screen name="session" options={{ gestureEnabled: false }} />
        {/* The App Store listing's privacy policy and support pages. */}
        <Stack.Screen name="privacy" />
        <Stack.Screen name="support" />
      </Stack>
    </GestureHandlerRootView>
  );
}
