// Task Sharing on Android and the web: plain headers, dark in dark mode
// through the navigation theme. (iOS: _layout.ios.tsx.)
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { useColorScheme } from "react-native";

export default function TaskSharingLayout() {
  const rawTheme = useColorScheme();
  const theme = rawTheme === "dark" ? "dark" : "light";

  return (
    <ThemeProvider value={theme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          headerTintColor: theme === "dark" ? "white" : "black",
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: "Task Sharing",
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
    </ThemeProvider>
  );
}
