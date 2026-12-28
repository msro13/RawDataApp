// The speed knob of the engine failure practice (28 Dec 2026, the user:
// "regarding the speed, display a knob. So that the pilot flying can pull
// speed or manage speed. He will simply do this by tapping the knob"): the
// flight game's own, under its window. A tap pulls it, to a selected speed,
// or pushes it back to managed; slid across it turns, and down or up it
// pulls and pushes, as on the FCU. Nothing to set on the runway.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import Module from "@/components/flightgame/controls/Module";
import { Knob } from "@/components/flightgame/fcu/GlareshieldFcu";
import { RING_R } from "@/components/flightgame/fcu/glareshield";
import { useKnobGesture } from "@/components/flightgame/fcu/useKnobGesture";
import { COLORS, FCU, PFD_FONT_BOLD, UI } from "@/components/flightgame/theme";
import type { Selection } from "@/sim/efato/fcu";

const PAD = 4;
const SLOP = { top: 0, bottom: 0, left: 2, right: 0 };

type Props = {
  width: number;
  height: number;
  value: string; // the window's: dashes, managed
  managed: boolean;
  off: boolean;
  highlight: boolean; // the coach's
  onSelect: (s: Selection) => void;
};

function SpeedKnob({ width, height, value, managed, off, highlight, onSelect }: Props) {
  const act = (action: "push" | "pull") => () => {
    if (!off) onSelect({ fcu: "SPD", action });
  };
  const onTurn = (clicks: number) => {
    if (!off) onSelect({ fcu: "SPD", action: "turn", clicks });
  };
  const onTap = act(managed ? "pull" : "push");
  const { pan, active } = useKnobGesture({ onTurn, onTap, onPush: act("push"), onPull: act("pull") }, SLOP);
  const inner = height - 2 * (PAD + 1);
  const windowH = Math.max(18, Math.min(26, inner * 0.27));
  const stateH = Math.max(10, Math.min(14, inner * 0.15));
  const knob = Math.min(width - 2 * PAD - 8, inner - windowH - stateH - 4);
  return (
    <GestureDetector gesture={pan}>
      <View
        style={{ width, height }}
        accessible
        accessibilityRole="adjustable"
        accessibilityState={{ disabled: off }}
        accessibilityLabel={`Speed knob, ${managed ? "managed" : `${value} knots selected`}`}
        accessibilityHint={`Tap to ${managed ? "pull: selected speed" : "push: managed speed"}. Slide across to turn.`}
        accessibilityActions={[
          { name: "increment" },
          { name: "decrement" },
          { name: "activate", label: managed ? "Pull speed" : "Manage speed" },
        ]}
        onAccessibilityAction={({ nativeEvent: e }) => {
          if (e.actionName === "activate") onTap();
          else onTurn(e.actionName === "increment" ? 1 : -1);
        }}
      >
        <Module width={width} height={height} padding={PAD} style={[styles.module, highlight && styles.lit]}>
          <View style={[styles.window, { height: windowH }]}>
            <Text style={styles.label}>SPD</Text>
            <Text style={[styles.value, { fontSize: windowH * 0.78, lineHeight: windowH }]} numberOfLines={1}>
              {value}
            </Text>
            <View style={[styles.dot, !managed && styles.dotOff]} />
          </View>
          <View style={[{ width: knob, height: knob }, off && styles.off]}>
            <Knob kind="SPD" s={knob / (2 * RING_R)} active={active && !off} />
          </View>
          <Text
            style={[
              styles.state,
              { fontSize: stateH * 0.8, lineHeight: stateH },
              managed ? styles.managed : styles.selected,
              off && styles.off,
            ]}
          >
            {managed ? "MANAGED" : "SELECTED"}
          </Text>
        </Module>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  module: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  lit: {
    borderWidth: 2,
    borderColor: UI.coach,
    padding: PAD - 1,
  },
  window: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: FCU.lcd,
    borderWidth: 1,
    borderColor: FCU.lcdEdge,
  },
  label: {
    color: COLORS.white,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 8,
  },
  value: {
    color: FCU.digit,
    fontFamily: PFD_FONT_BOLD,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: FCU.digit,
  },
  dotOff: {
    opacity: 0,
  },
  state: {
    fontFamily: PFD_FONT_BOLD,
  },
  // As the PFD shows the target.
  managed: {
    color: COLORS.magenta,
  },
  selected: {
    color: COLORS.cyan,
  },
  off: {
    opacity: 0.45,
  },
});

export default React.memo(SpeedKnob);
