import { useRouter } from "expo-router";
import { useCallback } from "react";

import SignInSheet from "@/components/account/SignInSheet";

// The sign-in offer, a modal sheet from the onboarding and Profile (iOS
// only: elsewhere the sheet goes straight back).
export default function SignInRoute() {
  const router = useRouter();
  const close = useCallback(() => (router.canGoBack() ? router.back() : router.replace("/")), [router]);
  return <SignInSheet onClose={close} />;
}
