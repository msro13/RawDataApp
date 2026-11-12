import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile } from "@/components/tester/store";

// The beta tester's first launch; the dashboard slides up after it.
export default function OnboardingRoute() {
  const router = useRouter();
  return (
    <Onboarding
      onDone={(p) => {
        saveProfile(p);
        router.replace("/home");
      }}
    />
  );
}
