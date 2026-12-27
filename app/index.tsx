import { View } from "react-native";
import { Redirect } from "expo-router";

import { useLook } from "@/components/ui/scheme";
import { useTesterProfile } from "@/components/tester/store";

// The app opens on the tester's dashboard (Home, Fly, Procedures, Profile),
// or on the onboarding the first time (decided 12 Nov 2026). The approach
// setup is the Fly tab's; the old modules menu stays at /menu.
export default function Index() {
  const { HOME } = useLook();
  const profile = useTesterProfile();
  // The web's static render knows no profile yet: an empty page until it does.
  if (profile === undefined) return <View style={{ flex: 1, backgroundColor: HOME.backdrop }} />;
  return <Redirect href={profile ? "/home" : "/onboarding"} />;
}
