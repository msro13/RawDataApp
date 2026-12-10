import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { HOME, SPACING } from "@/components/flightgame/theme";
import Conversation from "@/components/interview/Conversation";
import { interviewById, removeInterview } from "@/components/interview/historyStore";
import { FOCUS_INFO, ratingsLine } from "@/components/interview/interview";
import { Card, Row } from "@/components/tester/Cards";
import Sheet, { DoneButton } from "@/components/tester/Sheet";

const dateOf = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

// A past interview, read back (from app/interview/index.tsx): what was
// asked and answered, the coach's feedback on each answer (a tap opens its
// better answer) and the verdict; Delete asks for a second tap.
export default function InterviewReview() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [entry] = useState(() => interviewById(id));
  const [confirm, setConfirm] = useState(false);

  return (
    <Sheet title="Interview" modal right={<DoneButton onPress={() => router.back()} label="Back" />}>
      {entry ? (
        <>
          <Text style={styles.meta}>
            {FOCUS_INFO[entry.setup.focus].label} · {entry.questions} questions · Airbus {entry.setup.aircraft}
          </Text>
          <Text style={styles.meta2}>
            {dateOf(entry.at)} · {ratingsLine(entry)}
          </Text>
          <View style={styles.conversation}>
            <Conversation entry={entry} />
          </View>
          <Card>
            <Row
              first
              icon="delete-outline"
              destructive
              title={confirm ? "Tap again to delete" : "Delete this interview"}
              detail={confirm ? "It is kept on this device only" : undefined}
              onPress={() => {
                if (!confirm) return setConfirm(true);
                removeInterview(entry.id);
                router.back();
              }}
            />
          </Card>
        </>
      ) : (
        <Text style={styles.meta2}>This interview is no longer on this device.</Text>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginHorizontal: SPACING.xs,
  },
  meta2: {
    color: HOME.text2,
    fontSize: 14,
    marginHorizontal: SPACING.xs,
    marginTop: -SPACING.sm,
  },
  conversation: {
    marginVertical: SPACING.md,
  },
});
