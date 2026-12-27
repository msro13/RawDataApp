import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { TextLink } from "@/components/ui/Ink";
import { LANDING_START_RA_FT } from "@/sim/game/landing";
import type { Lesson } from "./lesson";

export function LandingCoach({ step, tilt, feet, flareFt, top, skip }: {
  step: Lesson; tilt: boolean; feet: number; flareFt: number; top: number; skip: () => void;
}) {
  const pull = tilt ? "Tilt the device gently towards you." : "Drag the stick down to the blue line.";
  const tip = () => {
    switch (step) {
      case "practice": return ["Try the controls", pull + " This raises the nose."];
      case "centre": return ["Now centre the stick", tilt ? "Return to your starting angle to begin." : "Let go of the stick to start the approach."];
      case "approach":
        if (feet > LANDING_START_RA_FT - 75) return ["Keep the runway centred", "Use small movements. Speed is automatic."];
        if (feet <= 110 && feet > flareFt + 15) return ["Get ready to flare", `At ${flareFt} feet, gently raise the nose to slow your descent.`];
        return null;
      case "flare": return ["Flare now", pull + " Hold it there."];
      case "hold": return ["Hold the flare", tilt ? "Tilt gently towards you and hold until touchdown." : "Pull back to the blue line and hold until touchdown."];
      case "idle": return ["Reduce thrust", "Drag the levers down to the first stop (IDLE)."];
      default: return null;
    }
  };
  const words = tip();
  if (!words) return null;
  return (
    <View pointerEvents="box-none" style={[styles.row, { top }]}>
      <View style={styles.card}>
        <View style={styles.copy} accessibilityLiveRegion="polite">
          <Text style={styles.meta}>{step === "approach" ? "IN FLIGHT" : "PAUSED"}  ·  {Math.round(feet)} FT</Text>
          <Text style={styles.title}>{words[0]}</Text>
          <Text style={styles.text}>{words[1]}</Text>
        </View>
        <TextLink title="Skip" accessibilityLabel="Skip tutorial" tint="#D8DDE5" text="subheadline" onPress={skip} style={styles.skip} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { position: "absolute", left: 12, right: 12, alignItems: "center" },
  card: { width: "100%", maxWidth: 420, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(12,16,22,0.96)", borderRadius: 18, paddingLeft: 16, paddingVertical: 12 },
  copy: { flex: 1, gap: 3 },
  meta: { color: "#78E5FF", fontSize: 11, letterSpacing: 1.2, fontWeight: "700" },
  title: { color: "white", fontSize: 18, fontWeight: "700" },
  text: { color: "#D8DDE5", fontSize: 15, lineHeight: 19 },
  skip: { minWidth: 62, minHeight: 50, paddingHorizontal: 16 },
});
