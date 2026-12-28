import { useRouter } from "expo-router";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile } from "@/components/tester/store";
import { AlwaysDark } from "@/components/ui/scheme";

// First launch. Home starts the guided flight only for Start landing.
// Dark on any device: it is a picture of the night.
export default function OnboardingRoute() {
  const router = useRouter();
  return (
    <AlwaysDark>
    <Onboarding
      onDone={(p, destination) => {
        saveProfile(p);
        router.replace(destination === "first" ? { pathname: "/home", params: { start: "first" } } : destination);
      }}
    />
    </AlwaysDark>
  );
}
