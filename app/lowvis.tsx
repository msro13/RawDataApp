import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";

import { tallyText } from "@/components/flightgame/lowvis/results";
import { lowVisResultsStore } from "@/components/flightgame/lowvis/resultsStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { DEFAULT_SETTINGS, difficultyLabel } from "@/components/settings/settings";
import { useSettings } from "@/components/settings/store";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { LOWVIS_DH_FT, LOWVIS_SCENARIOS, LOWVIS_START, lowVisWeatherText, type LowVisId } from "@/sim/game/lowvis";

const ICON = { above: "wb-cloudy", minima: "cloud", below: "foggy", unknown: "help-outline" } as const satisfies Record<LowVisId, string>;
const TINT: Record<LowVisId, string> = { above: HOME.accent, minima: "#5E5CE6", below: "#8E8E93", unknown: "#BF5AF2" };

// Low visibility training (decided 16 Nov 2026, the user: a feature of its
// own), a modal sheet over the tabs: what the approach is, then the weather
// to fly it in. A weather replaces the sheet with the game, so leaving the
// game returns to the tabs.
export default function LowVisScreen() {
  const router = useRouter();
  const results = lowVisResultsStore.use() ?? {};
  const settings = useSettings() ?? DEFAULT_SETTINGS;
  const done = (
    <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>Close</Text>
    </Pressable>
  );
  return (
    <Sheet title="Low visibility" modal right={done}>
      <Text style={styles.lead}>
        An ILS in fog, flown by hand on the instruments down to the CAT I minimum: {LOWVIS_DH_FT} ft on the radio altimeter. There you decide:
        land, or go around.
      </Text>

      <SectionLabel>How it goes</SectionLabel>
      <Card>
        <Row
          first
          icon="flight-land"
          title={`You start ${LOWVIS_START.distNm} NM out`}
          detail="On the localizer and the glideslope, flaps full, gear down. The flight directors are on and the autothrust holds the speed: you fly the sidestick."
        />
        <Row
          icon="campaign"
          tint={HOME.orange}
          soft
          title="HUNDRED ABOVE, then MINIMUM"
          detail={`Called at ${LOWVIS_DH_FT + 100} ft and ${LOWVIS_DH_FT} ft. Look up from the instruments at MINIMUM.`}
        />
        <Row icon="check-circle" tint={HOME.green} soft title="Lights in sight: continue" detail="Keep the same path down to the flare and land." />
        <Row
          icon="flight-takeoff"
          tint={HOME.red}
          soft
          title="Nothing in sight: go around"
          detail="Thrust levers fully forward to TOGA and pull up to the flight director's bars."
        />
      </Card>

      <SectionLabel>Choose the weather</SectionLabel>
      <Card>
        {LOWVIS_SCENARIOS.map((sc, i) => {
          const tally = tallyText(results[sc.id]);
          const weather = sc.weather ? lowVisWeatherText(sc.weather) : "Cloud and RVR not told";
          return (
            <Row
              key={sc.id}
              first={i === 0}
              icon={ICON[sc.id]}
              tint={TINT[sc.id]}
              soft={sc.id === "unknown"}
              title={sc.title}
              detail={`${weather}\n${sc.summary}${tally ? `\n${tally}` : ""}`}
              onPress={() => router.replace({ pathname: "/flightgame/play", params: { mode: "lowvis", lv: sc.id } })}
            />
          );
        })}
      </Card>
      <Text style={styles.note}>
        Difficulty: {difficultyLabel(settings.difficulty)}. Change it in Settings. After each approach a debrief tells you what there was
        to see at the minimum and whether your call was the right one.
      </Text>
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
  lead: {
    color: HOME.text2,
    fontSize: 16,
    lineHeight: 22,
    marginTop: -SPACING.sm,
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    marginLeft: SPACING.xs,
  },
});
