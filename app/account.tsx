import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import AccountSheet from "@/components/account/AccountSheet";
import { HOME, SPACING } from "@/components/flightgame/theme";
import Sheet from "@/components/tester/Sheet";

// Signing in (decided 18 Nov 2026, the user: Clerk, iPhone and iPad only,
// never required): a modal sheet from Profile, and the onboarding's last
// page (`?from=onboarding`), where skipping goes on to the dashboard.
export default function AccountRoute() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const onboarding = from === "onboarding";
  const done = () => (onboarding ? router.replace("/home") : router.back());
  const close = onboarding ? null : (
    <Pressable onPress={done} hitSlop={10} accessibilityRole="button" style={styles.close}>
      <Text style={styles.closeText}>Cancel</Text>
    </Pressable>
  );
  return (
    <Sheet title="Account" modal={!onboarding} right={close}>
      <AccountSheet onDone={done} skipLabel={onboarding ? "Continue without account" : "Not now"} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  close: { minHeight: 44, justifyContent: "center", paddingHorizontal: SPACING.sm },
  closeText: { color: HOME.accent, fontSize: 17 },
});
