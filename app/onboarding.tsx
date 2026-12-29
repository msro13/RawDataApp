import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile } from "@/components/tester/store";

// First launch. Home starts the guided flight only for Start your first landing.
export default function OnboardingRoute() {
  const router = useRouter();
  return (
    <Onboarding
      onDone={(p, destination) => {
        saveProfile(p);
        router.replace(destination === "first" ? { pathname: "/home", params: { start: "first" } } : destination);
      }}
    />
  );
}
