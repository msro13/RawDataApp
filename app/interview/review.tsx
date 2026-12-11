import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/components/account/useAccount";
import { INK, SPACING } from "@/components/flightgame/theme";
import Conversation from "@/components/interview/Conversation";
import { interviewById, removeInterview } from "@/components/interview/historyStore";
import { useVoice } from "@/components/interview/useVoice";
import { InkScreen, RoundButton, TextLink } from "@/components/ui/Ink";
import { FOCUS_INFO, ratingsLine } from "@/components/interview/interview";

const dateOf = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

// A past interview, read back (from app/interview/index.tsx), in the
// black-and-white look (INK): what was asked and answered, the coach's
// feedback on each answer (a tap opens its better answer) and the verdict;
// Delete asks for a second tap.
export default function InterviewReview() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, demo } = useLocalSearchParams<{ id?: string; demo?: string }>();
  const [entry] = useState(() => interviewById(id));
  const [confirm, setConfirm] = useState(false);
  const voice = useVoice(useAccount().getToken, __DEV__ && demo === "1");

  return (
    <InkScreen left={<RoundButton icon="chevron-left" label="Back to your interviews" onPress={() => router.back()} />}>
      <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}>
        {entry ? (
          <>
            <Text style={styles.headline} accessibilityRole="header">
              {`${FOCUS_INFO[entry.setup.focus].label} · ${entry.setup.aircraft}`}
            </Text>
            <Text style={styles.meta}>{`${dateOf(entry.at)} · ${entry.questions} questions`}</Text>
            <Text style={styles.meta}>{ratingsLine(entry)}</Text>
            <View style={styles.conversation}>
              <Conversation entry={entry} voice={voice} />
            </View>
            <TextLink
              title={confirm ? "Tap again to delete it from this device" : "Delete this interview"}
              tint={INK.weak}
              onPress={() => {
                if (!confirm) return setConfirm(true);
                voice.stop();
                removeInterview(entry.id);
                router.back();
              }}
            />
          </>
        ) : (
          <Text style={styles.meta}>This interview is no longer on this device.</Text>
        )}
      </ScrollView>
    </InkScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    gap: SPACING.xs,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  headline: {
    color: INK.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginHorizontal: SPACING.xs,
  },
  meta: {
    color: INK.text2,
    fontSize: 16,
    marginHorizontal: SPACING.xs,
  },
  conversation: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.lg,
  },
});
