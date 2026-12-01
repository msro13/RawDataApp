import { Stack } from "expo-router";
import { useColorScheme } from "@/components/ui/scheme";

// Opened deep (Home's Quiz and Progress), the phases' page lies under the
// screen, so its back button says "Phases" and goes there (1 Dec 2026: it
// said Phases and went back to Home).
export const unstable_settings = { initialRouteName: "index" };

export default function TaskSharingLayout() {
  const rawTheme = useColorScheme();
  const theme = rawTheme === "dark" ? "dark" : "light";

  return (
    <Stack
      screenOptions={{
        headerTintColor: theme === "dark" ? "white" : "black",
      }}
    >
      <Stack.Screen
        name="index"
        // A plain header: iOS, with its large transparent one, has its own
        // layout (_layout.ios.tsx); on the web a transparent header sat
        // over the first row.
        options={{
          title: "Procedures",
        }}
      />
      <Stack.Screen
        name="browse"
        options={{
          title: "Browse",
          headerBackTitle: "Phases",
        }}
      />
      <Stack.Screen
        name="practice"
        options={{
          title: "Practice",
          headerBackTitle: "Phases",
        }}
      />
      <Stack.Screen
        name="quiz"
        options={{
          title: "Quiz",
          headerBackTitle: "Phases",
        }}
      />
      <Stack.Screen
        name="progress"
        options={{
          title: "Progress",
          headerBackTitle: "Phases",
        }}
      />
    </Stack>
  );
}
