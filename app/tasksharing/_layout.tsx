import { Stack } from "expo-router";
import { useColorScheme } from "react-native";

export default function TaskSharingLayout() {
  const rawTheme = useColorScheme();
  const theme = rawTheme === "dark" ? "dark" : "light";
  // The screens' own background, so the header runs on into the content
  // instead of the navigator's light default.
  const background = theme === "dark" ? "#000000" : "#f2f2f7";

  return (
    <Stack
      screenOptions={{
        headerTintColor: theme === "dark" ? "white" : "black",
        headerStyle: { backgroundColor: background },
        contentStyle: { backgroundColor: background },
        statusBarStyle: theme === "dark" ? "light" : "dark",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "A350 procedures",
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
    </Stack>
  );
}
