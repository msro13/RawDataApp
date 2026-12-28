// What lies at the foot of the windshield (28 Dec 2026, the user: "The
// difficulty should come from flying the aircraft, never from the
// interface"): by hand, a strip with the offset, the load on the pedals and
// the trim; with the AP on, the FCU's windows (the A350's AFS CP) to check the
// clearance on, turned, pushed and pulled as the game's own.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { useKnobGesture } from "@/components/flightgame/fcu/useKnobGesture";
import { COLORS, EFIS, PFD_FONT_BOLD, RADIUS, UI } from "@/components/flightgame/theme";
import type { Selection, WindowName } from "@/sim/efato/fcu";
import OrderButton from "./OrderButton";
import type { Hud } from "./hud";

export const PANEL_H = 54;
export const STRIP_H = 21;

type Props = { hud: Hud; select: (s: Selection) => void; verify: () => void };
const slop = { top: 0, bottom: 0, left: 0, right: 0 };

function Selector({ name, value, select, managed }: { name: WindowName; value: string; select: Props["select"]; managed: boolean }) {
  // Same gesture vocabulary and detents as the normal FCU.
  const onTurn = (clicks: number) => select({ fcu: name, action: "turn", clicks });
  const onPush = () => select({ fcu: name, action: "push" });
  const onPull = () => select({ fcu: name, action: "pull" });
  const { pan, active } = useKnobGesture({ onTurn, onPush, onPull }, slop);
  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.knob, active && styles.focus]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={name + " " + value + (managed ? ", managed" : "")}
        accessibilityHint="Slide across to turn, tap to push or drag down to pull"
        accessibilityActions={[
          { name: "increment" },
          { name: "decrement" },
          { name: "activate", label: "Push" },
          { name: "pull", label: "Pull" },
        ]}
        onAccessibilityAction={({ nativeEvent: e }) => {
          if (e.actionName === "activate") onPush();
          else if (e.actionName === "pull") onPull();
          else onTurn(e.actionName === "increment" ? 1 : -1);
        }}
      >
        <Text style={styles.label}>{`‹ ${name}${managed ? " ●" : ""} ›`}</Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
    </GestureDetector>
  );
}
export function GuidancePanel({ hud, select, verify }: Props) {
  const { fcu, track } = hud;
  return (
    <View style={styles.panel}>
      <Selector name="SPD" value={fcu.spd.text} managed={fcu.spd.dot} select={select} />
      <Selector name="HDG" value={fcu.hdg.text} managed={fcu.hdg.dot} select={select} />
      <Selector name="ALT" value={fcu.alt.text} managed={fcu.alt.dot} select={select} />
      <View style={[styles.check, hud.tap === "VERIFY" && styles.focus]}>
        <Text style={styles.label}>{track}</Text>
        <OrderButton title={hud.verified ? "Close" : "Verify"} onPress={verify} small dark text="footnote" style={styles.confirm} />
      </View>
    </View>
  );
}
// Immediately adjacent to the attitude display. The white control and
// cyan trim marks on the pedals show the same difference as LOAD here.
export function HandlingStrip({ hud }: { hud: Hud }) {
  return (
    <View style={styles.strip} pointerEvents="none">
      {hud.notice ? (
        <Text style={styles.notice} numberOfLines={1} adjustsFontSizeToFit>
          {hud.notice}
        </Text>
      ) : (
        <>
          {hud.motion ? <Text style={styles.label}>{hud.motion}</Text> : null}
          <Text style={styles.load}>{hud.load}</Text>
          <Text style={styles.trim}>{hud.trimText}</Text>
          {hud.lift ? <Text style={styles.label}>{hud.lift}</Text> : null}
        </>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  panel: { flexDirection: "row", gap: 4, padding: 3, height: PANEL_H, backgroundColor: EFIS.panel, borderRadius: RADIUS.md },
  knob: {
    flex: 1,
    backgroundColor: COLORS.black,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: UI.knobEdge,
    alignItems: "center",
    justifyContent: "center",
  },
  focus: { borderColor: UI.coach },
  label: { fontFamily: PFD_FONT_BOLD, color: COLORS.white, fontSize: 10 },
  value: { fontFamily: PFD_FONT_BOLD, color: COLORS.amber, fontSize: 16 },
  check: { flex: 1, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: RADIUS.sm, borderColor: UI.glassEdge },
  confirm: { height: 32, paddingHorizontal: 4, width: "100%" },
  strip: {
    height: STRIP_H,
    borderRadius: RADIUS.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    backgroundColor: COLORS.black,
  },
  trim: { color: COLORS.cyan, fontSize: 12, fontFamily: PFD_FONT_BOLD },
  load: { color: COLORS.green, fontSize: 12, fontFamily: PFD_FONT_BOLD },
  notice: { color: COLORS.amber, fontSize: 12, fontWeight: "600" },
});
