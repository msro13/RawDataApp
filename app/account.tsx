import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import AccountSheet from "@/components/account/AccountSheet";
import type { SignedIn } from "@/components/account/AccountSheet.types";
import { HOME, SPACING } from "@/components/flightgame/theme";
import Sheet from "@/components/tester/Sheet";
import { adoptAccountName } from "@/components/tester/store";

// Signing in from Profile (decided 18 Nov 2026, the user: Clerk, iPhone and
// iPad only, never required), a modal sheet. The onboarding shows the same
// sheet itself after its welcome (components/tester/Onboarding.tsx).
// Signed in here, a tester still called "Pilot" takes the account's first
// name, the one the ranking shows.
export default function AccountRoute() {
  const router = useRouter();
  const done = (signedIn: SignedIn | null) => {
    if (signedIn) adoptAccountName(signedIn.firstName);
    router.back();
  };
  const close = (
    <Pressable onPress={() => done(null)} hitSlop={10} accessibilityRole="button" style={styles.close}>
      <Text style={styles.closeText}>Cancel</Text>
    </Pressable>
  );
  return (
    <Sheet title="Account" modal fill right={close}>
      <AccountSheet onDone={done} skipLabel="Not now" />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  close: { minHeight: 44, justifyContent: "center", paddingHorizontal: SPACING.sm },
  closeText: { color: HOME.accent, fontSize: 17 },
});
