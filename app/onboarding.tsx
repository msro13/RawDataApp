import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import Onboarding from "@/components/tester/Onboarding";
import { saveProfile, useTesterProfile } from "@/components/tester/store";

// The beta tester's first launch; the dashboard slides up after it. A
// tester who signs in to an account that already has a profile (a
// reinstall, another iPhone: components/account) skips the questions.
export default function OnboardingRoute() {
  const router = useRouter();
  const profile = useTesterProfile();
  const answered = useRef(false); // the profile is this onboarding's own
  useEffect(() => {
    if (profile && !answered.current) router.replace("/home");
  }, [profile, router]);
  return (
    <Onboarding
      onAnswers={(p) => {
        answered.current = true;
        saveProfile(p);
      }}
      onDone={() => router.replace("/home")}
    />
  );
}
