import { Stack } from "expo-router";

import { INK } from "@/components/flightgame/theme";

// The command upgrade interview (10 Dec 2026), a modal sheet from Home's
// tile: its setup and the interviews kept (index), the interview itself,
// written (chat) or spoken (live), and a past one read again (review), pushed
// within the sheet, on black (INK) through every push.
export const unstable_settings = { initialRouteName: "index" };

export default function InterviewLayout() {
  return <Stack screenOptions={{ headerShown: false, statusBarStyle: "light", contentStyle: { backgroundColor: INK.bg } }} />;
}
