import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile, skipOnboarding } from "@/components/tester/store";

// The beta tester's first launch; the dashboard slides up after it. It can
// be skipped, and opened again later from Home, Settings or Profile: then
// it goes back to where it was opened from.
export default function OnboardingRoute() {
  const router = useRouter();
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/home"));
  return (
    <Onboarding
      onDone={(p) => {
        saveProfile(p);
        leave();
      }}
      onSkip={() => {
        skipOnboarding();
        leave();
      }}
    />
  );
}
