import { Stack } from "expo-router";

// The command upgrade interview (10 Dec 2026), a modal sheet from Home's
// tile: its setup and the interviews kept (index), the interview itself
// (chat), and a past one read again (review), pushed within the sheet.
export const unstable_settings = { initialRouteName: "index" };

export default function InterviewLayout() {
  return <Stack screenOptions={{ headerShown: false, statusBarStyle: "light" }} />;
}
