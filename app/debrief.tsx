import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { DebriefBody, DebriefButton } from "@/components/flightgame/debrief/DebriefCard";
import { flyAgainParams } from "@/components/flightgame/debrief/flyAgain";
import { debriefOfEntry, setupText, whenFlown } from "@/components/flightgame/debrief/log";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import Sheet from "@/components/tester/Sheet";

// A logged approach's debrief, a modal sheet from the Approach tab: when
// and how it was set up, the debrief as it showed after the approach, and
// Fly it again, which flies that setup (the game takes the sheet's place,
// so leaving it returns to the tabs).
export default function DebriefRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const entry = useApproachLog().find((e) => e.id === id);
  const done = (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/approach"))}
      hitSlop={10}
      accessibilityRole="button"
      style={styles.done}
    >
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  );
  return (
    <Sheet title="Debrief" modal right={done}>
      {entry ? (
        <>
          <View>
            <DebriefBody debrief={debriefOfEntry(entry)} kicker={whenFlown(entry.at)} setup={setupText(entry.setup)} />
          </View>
          <View style={styles.again}>
            <DebriefButton
              label="Fly it again"
              primary
              onPress={() => router.replace({ pathname: "/flightgame/play", params: flyAgainParams(entry.setup) })}
            />
          </View>
        </>
      ) : (
        <Text style={styles.gone}>This approach is no longer in the log.</Text>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  done: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  doneText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
  },
  again: {
    flexDirection: "row",
    marginTop: SPACING.sm,
  },
  gone: {
    color: HOME.text2,
    fontSize: 17,
  },
});
