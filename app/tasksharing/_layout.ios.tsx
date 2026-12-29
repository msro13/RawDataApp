// Task Sharing on iOS: the same screens as _layout.tsx, with transparent
// headers so the glass content runs under them. iOS 26 draws its own scroll
// edge effect there; earlier versions get a blur.
import { Stack } from "expo-router";
import { ACTIVITIES } from "@/components/ui/activities";
import { useColorScheme } from "@/components/ui/scheme";

import { liquidGlass } from "@/components/ios/Glass";

// Opened deep (Home's Quiz and Progress), the phases' page lies under the
// screen, so its back button says "Phases" and goes there (1 Dec 2026: it
// said Phases and went back to Home).
export const unstable_settings = { initialRouteName: "index" };

export default function TaskSharingLayout() {
  const dark = useColorScheme() === "dark";
  const blur = liquidGlass ? undefined : dark ? "systemChromeMaterialDark" : "systemChromeMaterialLight";

  return (
    <Stack
      screenOptions={{
        headerTintColor: dark ? "white" : "black",
        headerTransparent: true,
        headerShadowVisible: false,
        headerBlurEffect: blur,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: ACTIVITIES.tasks.title,
          headerLargeTitle: true,
          headerLargeTitleShadowVisible: false,
          headerLargeStyle: { backgroundColor: "transparent" },
        }}
      />
      <Stack.Screen name="browse" options={{ title: "Browse", headerBackTitle: "Phases" }} />
      <Stack.Screen name="practice" options={{ title: "Practice", headerBackTitle: "Phases" }} />
      <Stack.Screen name="quiz" options={{ title: "Quiz", headerBackTitle: "Phases" }} />
      <Stack.Screen name="progress" options={{ title: "Progress", headerBackTitle: "Phases" }} />
    </Stack>
  );
}
