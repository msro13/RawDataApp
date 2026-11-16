// The low visibility training's debrief over the cockpit (sim/game/lowvis):
// whether the call at the minimum was the right one, why, the weather it
// was flown in (the unknown one is told here), and the figures at the
// minimum and after it.
import React from "react";
import { StyleSheet, Text } from "react-native";

import { Debrief, VERDICT_COLOUR } from "@/components/flightgame/landing/LandingOverlay";
import { HOME, SPACING } from "@/components/flightgame/theme";
import type { LowVisReport } from "@/sim/game/lowvis";

export default function LowVisDebrief({ report, onAgain, onExit }: { report: LowVisReport; onAgain: () => void; onExit: () => void }) {
  return (
    <Debrief
      kicker="Low visibility debrief"
      title={report.headline}
      sentence
      accent={VERDICT_COLOUR[report.verdict]}
      items={report.items}
      onAgain={onAgain}
      onExit={onExit}
    >
      <Text style={styles.detail}>{report.detail}</Text>
      <Text style={styles.weather}>{report.weather}</Text>
    </Debrief>
  );
}

const styles = StyleSheet.create({
  detail: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    marginTop: SPACING.sm,
  },
  weather: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    marginTop: SPACING.sm,
  },
});
