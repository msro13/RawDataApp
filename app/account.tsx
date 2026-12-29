import { useLocalSearchParams, useRouter } from "expo-router";

import AccountSheet from "@/components/account/AccountSheet";
import type { SignedIn } from "@/components/account/AccountSheet.types";
import { useAccount } from "@/components/account/useAccount";
import Sheet from "@/components/tester/Sheet";
import { adoptAccountName, useTesterProfile } from "@/components/tester/store";

// Signing in (decided 18 Nov 2026, the user: Clerk, iPhone and iPad only,
// never required), a modal sheet. The ranking is the reason to sign in (28
// Nov 2026, the user: the Challenge first).
// Signed in here, a pilot still called "Pilot" takes the account's name,
// or the one the sheet asks for when the account has none; a name chosen
// before stays (28 Nov 2026, the user). Home opens it once after the
// first landing, its words in `title` and `lead` (components/tester/firstFlight.ts).
export default function AccountRoute() {
  const router = useRouter();
  const account = useAccount();
  const profile = useTesterProfile();
  const { title, lead } = useLocalSearchParams<{ title?: string; lead?: string }>();
  const done = (signedIn: SignedIn | null) => {
    if (signedIn) adoptAccountName(signedIn.name);
    router.back();
  };
  return (
    <Sheet
      title={account.available ? (title ?? "Join the ranking") : "Account"}
      intro={
        account.available
          ? (lead ?? "Put your softest Challenge on the board, and keep your results on any iPhone or iPad.")
          : "Accounts are on iPhone and iPad. Everything you do here stays on this device."
      }
      modal
      fill
      onClose={() => done(null)}
    >
      <AccountSheet onDone={done} skipLabel="Not now" currentName={profile?.username} />
    </Sheet>
  );
}
