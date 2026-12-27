import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { DebriefBody } from "@/components/flightgame/debrief/DebriefCard";
import { flyAgainParams } from "@/components/flightgame/debrief/flyAgain";
import { debriefOfEntry, setupText, whenFlown } from "@/components/flightgame/debrief/log";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import Sheet from "@/components/tester/Sheet";
import { PillButton } from "@/components/ui/Ink";

// A logged approach's debrief, a modal sheet from the Approach tab: when
// and how it was set up, the debrief as it showed after the approach, and
// Fly it again, which flies that setup (the game takes the sheet's place,
// so leaving it returns to the tabs).
export default function DebriefRoute() {
  const styles = useStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const entry = useApproachLog().find((e) => e.id === id);
  return (
    <Sheet title="Debrief" modal onClose={() => (router.canGoBack() ? router.back() : router.replace("/logbook"))}>
      {entry ? (
        <>
          <View>
            <DebriefBody debrief={debriefOfEntry(entry)} kicker={whenFlown(entry.at)} setup={setupText(entry.setup)} />
          </View>
          <PillButton
            title="Fly it again"
            onPress={() => router.replace({ pathname: "/flightgame/play", params: flyAgainParams(entry.setup) })}
            style={styles.again}
          />
        </>
      ) : (
        <Text style={styles.gone}>This approach is no longer in the log.</Text>
      )}
    </Sheet>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  again: {
    marginTop: SPACING.sm,
  },
  gone: {
    color: HOME.text2,
    fontSize: 17,
  },
}));
