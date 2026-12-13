import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile } from "@/components/tester/store";

// The beta tester's first launch: one question and Fly, then the dashboard
// slides up with the Career's first level over it unless the onboarding
// was skipped (Home opens it: `start=first`), and after its landing the
// optional sign-in on iPhone and iPad (components/tester/firstFlight.ts).
export default function OnboardingRoute() {
  const router = useRouter();
  return (
    <Onboarding
      onDone={(p, fly) => {
        saveProfile(p);
        router.replace(fly ? { pathname: "/home", params: { start: "first" } } : "/home");
      }}
    />
  );
}
