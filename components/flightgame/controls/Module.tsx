// The cockpit's rounded modules and screws (decided 14 Dec 2026, the user,
// from a picture of a refined cockpit; COCKPIT in theme.ts): a pedestal
// module is a plate with rounded corners, a lit top edge and a shadow under
// it, held by a screw in each corner where asked. Since 21 Dec 2026 (the
// user, from a picture of a three-dimensional cockpit) graphite, lit from
// above, standing off the pedestal on a soft shadow; the screws domed.
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { COCKPIT } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";

export const MODULE_RADIUS = 16;
const SCREW = 8;
const SCREW_INSET = 7;

// A domed screw head, lit from the top left, its slot across.
export function Screw({ x, y, size = SCREW }: { x: number; y: number; size?: number }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.screw, SCREW_FACE, { left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2 }]}
    >
      <View style={[styles.slot, { width: size * 0.72 }]} />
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
    <View style={[styles.module, MODULE_FACE, { width, height, padding }, style]}>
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

const MODULE_FACE = gradient(`linear-gradient(180deg, ${COCKPIT.moduleTop} 0%, ${COCKPIT.module} 45%, ${COCKPIT.moduleBottom} 100%)`);
const SCREW_FACE = gradient(
  `radial-gradient(circle at 35% 30%, ${COCKPIT.screwLit} 0%, ${COCKPIT.screw} 45%, ${COCKPIT.screwSlot} 100%)`
);

const styles = StyleSheet.create({
  module: {
    borderRadius: MODULE_RADIUS,
    backgroundColor: COCKPIT.module,
    borderWidth: 1,
    borderColor: COCKPIT.moduleEdge,
    borderBottomColor: COCKPIT.moduleShade,
    // Standing off the pedestal: a tight shadow at its foot and a soft one
    // round it; inside, its top edge catching the light.
    boxShadow: `0px 2px 2px ${COCKPIT.shadow}, 0px 8px 16px rgba(0, 0, 0, 0.5), inset 0px 1px 0px ${COCKPIT.lit}`,
  },
  screw: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COCKPIT.screw,
    borderWidth: 0.5,
    borderColor: COCKPIT.screwSlot,
    boxShadow: `0px 1px 1px ${COCKPIT.shadow}`,
  },
  slot: {
    height: 1.2,
    backgroundColor: COCKPIT.screwSlot,
    transform: [{ rotate: "35deg" }],
  },
});
