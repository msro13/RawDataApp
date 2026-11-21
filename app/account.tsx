import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import AccountSheet from "@/components/account/AccountSheet";
import { HOME, SPACING } from "@/components/flightgame/theme";
import Sheet from "@/components/tester/Sheet";

// Signing in from Profile (decided 18 Nov 2026, the user: Clerk, iPhone and
// iPad only, never required), a modal sheet. The onboarding shows the same
// sheet itself after its welcome (components/tester/Onboarding.tsx).
export default function AccountRoute() {
  const router = useRouter();
  const done = () => router.back();
  const close = (
    <Pressable onPress={done} hitSlop={10} accessibilityRole="button" style={styles.close}>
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
