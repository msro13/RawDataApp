import { Platform } from "react-native";
import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile } from "@/components/tester/store";

// The beta tester's first launch; the dashboard slides up after it. On
// iPhone and iPad, an optional sign-in comes first (app/account.tsx).
export default function OnboardingRoute() {
  const router = useRouter();
  return (
    <Onboarding
      onDone={(p) => {
        saveProfile(p);
        router.replace(Platform.OS === "ios" ? "/account?from=onboarding" : "/home");
      }}
    />
  );
}
