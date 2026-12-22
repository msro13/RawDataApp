// The callout chips (decided 18 Nov 2026, the user: the memory items'
// callouts made by tapping a chip): when a failure's alert comes, three
// callouts under the game's bar, the right one among two others; a tap
// makes it (sim/failures/engine.ts checks it and its time). One call: they
// go at the first tap, right or wrong, the debrief saying which (decided 19
// Nov 2026, the user), or after a few seconds.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { detent } from "@/components/flightgame/haptics";
import { RADIUS, SPACING, UI } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";
import { CALLOUT_TEXT, type CalloutId } from "@/sim/failures/types";

export default function CalloutChips({
  chips,
  onTap,
  compact = false,
  maxWidth,
}: {
  chips: readonly CalloutId[];
  onTap: (id: CalloutId) => void;
  // Phone landscape: smaller, within the room over the displays (the
  // sidestick's panel may lie over the windshield's right side).
  compact?: boolean;
  maxWidth?: number;
}) {
  return (
    <Animated.View
      entering={FadeIn.duration(120)}
      exiting={FadeOut.duration(200)}
      style={[styles.wrap, maxWidth !== undefined && { maxWidth }]}
    >
      <Text style={styles.kicker} accessibilityRole="header">
        Callout
      </Text>
      <View style={styles.row}>
        {chips.map((id) => (
          <PillButton
            key={id}
            small
            dark
            text={compact ? "caption" : "subheadline"}
            title={CALLOUT_TEXT[id]}
            accessibilityLabel={`Callout: ${CALLOUT_TEXT[id]}`}
            onPress={() => {
              detent();
              onTap(id);
            }}
            style={[styles.chip, compact && styles.chipCompact]}
          />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 40,
  },
  chipCompact: {
    height: 32,
    paddingHorizontal: SPACING.md,
  },
  // On a dark capsule, so the label reads over the windshield's sky.
  wrap: {
    alignItems: "center",
    gap: SPACING.xs,
    marginHorizontal: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.xs + 2,
    paddingBottom: SPACING.sm,
    borderRadius: RADIUS.lg,
    backgroundColor: UI.barGlass,
  },
  kicker: {
    color: UI.text,
    fontSize: 13,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: SPACING.sm,
  },
});
