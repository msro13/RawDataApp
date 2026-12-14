// The cockpit's rounded modules and screws (decided 14 Dec 2026, the user,
// from a picture of a refined cockpit; COCKPIT in theme.ts): a pedestal
// module is a blue-grey plate with rounded corners, a lit top edge and a
// shadow under it, held by a screw in each corner where asked.
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { COCKPIT } from "@/components/flightgame/theme";

export const MODULE_RADIUS = 16;
const SCREW = 7;
const SCREW_INSET = 6;

export function Screw({ x, y, size = SCREW }: { x: number; y: number; size?: number }) {
  return (
    <View pointerEvents="none" style={[styles.screw, { left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2 }]}>
      <View style={[styles.slot, { width: size * 0.7 }]} />
    </View>
  );
}

type Props = {
  width: number;
  height: number;
  padding?: number;
  screws?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

export default function Module({ width, height, padding = 0, screws = false, style, children }: Props) {
  return (
    <View style={[styles.module, { width, height, padding }, style]}>
      {children}
      {screws && (
        <>
          <Screw x={SCREW_INSET} y={SCREW_INSET} />
          <Screw x={width - SCREW_INSET} y={SCREW_INSET} />
          <Screw x={SCREW_INSET} y={height - SCREW_INSET} />
          <Screw x={width - SCREW_INSET} y={height - SCREW_INSET} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  module: {
    borderRadius: MODULE_RADIUS,
    backgroundColor: COCKPIT.module,
    borderWidth: 1,
    borderColor: COCKPIT.moduleEdge,
    borderBottomColor: COCKPIT.moduleShade,
    boxShadow: "0px 3px 6px rgba(0, 0, 0, 0.45)",
  },
  screw: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COCKPIT.screw,
    borderWidth: 0.5,
    borderColor: COCKPIT.screwSlot,
  },
  slot: {
    height: 1,
    backgroundColor: COCKPIT.screwSlot,
    transform: [{ rotate: "35deg" }],
  },
});
