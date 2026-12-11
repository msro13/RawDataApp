import { useRouter } from "expo-router";

import AccountSheet from "@/components/account/AccountSheet";
import type { SignedIn } from "@/components/account/AccountSheet.types";
import Sheet from "@/components/tester/Sheet";
import { adoptAccountName, useTesterProfile } from "@/components/tester/store";

// Signing in from Profile (decided 18 Nov 2026, the user: Clerk, iPhone and
// iPad only, never required), a modal sheet. The onboarding shows the same
// sheet itself after its welcome (components/tester/Onboarding.tsx).
// Signed in here, a tester still called "Pilot" takes the account's name,
// or the one the sheet asks for when the account has none; a name chosen
// before stays (28 Nov 2026, the user).
export default function AccountRoute() {
  const router = useRouter();
  const profile = useTesterProfile();
  const done = (signedIn: SignedIn | null) => {
    if (signedIn) adoptAccountName(signedIn.name);
    router.back();
  };
  return (
    <Sheet title="Account" modal fill onClose={() => done(null)}>
      <AccountSheet onDone={done} skipLabel="Not now" currentName={profile?.username} />
    </Sheet>
  );
}
