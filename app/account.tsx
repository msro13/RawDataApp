import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import AccountSheet from "@/components/account/AccountSheet";
import type { SignedIn } from "@/components/account/AccountSheet.types";
import { HOME, SPACING } from "@/components/flightgame/theme";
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
  const close = (
    <Pressable onPress={() => done(null)} hitSlop={10} accessibilityRole="button" style={styles.close}>
      <Text style={styles.closeText}>Cancel</Text>
    </Pressable>
  );
  return (
    <Sheet title="Account" modal fill right={close}>
      <AccountSheet onDone={done} skipLabel="Not now" currentName={profile?.username} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  close: { minHeight: 44, justifyContent: "center", paddingHorizontal: SPACING.sm },
  closeText: { color: HOME.accent, fontSize: 17 },
});
