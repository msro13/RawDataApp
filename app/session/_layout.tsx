import { Stack } from "expo-router";

import { AlwaysDark } from "@/components/ui/scheme";

export default function SessionLayout() {
  return (
    <AlwaysDark>
    <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
      <Stack.Screen name="index" />
    </Stack>
    </AlwaysDark>
  );
}
