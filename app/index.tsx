import { View } from "react-native";
import { Redirect } from "expo-router";

import { HOME } from "@/components/flightgame/theme";
import { useOnboardingSkipped, useTesterProfile } from "@/components/tester/store";

// The app opens on the tester's dashboard (Home, Approach, Procedures,
// Feedback, Settings), or on the onboarding the first time (decided 12 Nov
// 2026), unless it was skipped (16 Nov 2026).
export default function Index() {
  const profile = useTesterProfile();
  const skipped = useOnboardingSkipped();
  // The web's static render knows no profile yet: black until it does.
  if (profile === undefined || skipped === undefined) return <View style={{ flex: 1, backgroundColor: HOME.backdrop }} />;
  return <Redirect href={profile || skipped ? "/home" : "/onboarding"} />;
}
