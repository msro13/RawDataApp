import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile } from "@/components/tester/store";

// The beta tester's first launch: a thank you, the optional sign-in on
// iPhone and iPad, then the dashboard slides up, with the Challenge over it
// unless the onboarding was skipped (Home opens it: `start=challenge`).
export default function OnboardingRoute() {
  const router = useRouter();
  return (
    <Onboarding
      onDone={(p, challenge) => {
        saveProfile(p);
        router.replace(challenge ? { pathname: "/home", params: { start: "challenge" } } : "/home");
      }}
    />
  );
}
