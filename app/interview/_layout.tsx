import { Stack } from "expo-router";

import { useBarStyle, useLook } from "@/components/ui/scheme";

// The command upgrade interview (10 Dec 2026), a modal sheet from Home's
// tile: its setup and the interviews kept (index), the interview itself,
// written (chat) or spoken (live), and a past one read again (review), pushed
// within the sheet, on black (INK) through every push.
export const unstable_settings = { initialRouteName: "index" };

export default function InterviewLayout() {
  const { INK } = useLook();
  return <Stack screenOptions={{ headerShown: false, statusBarStyle: useBarStyle(), contentStyle: { backgroundColor: INK.bg } }} />;
}
