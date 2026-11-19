// The callout chips (decided 18 Nov 2026, the user: the memory items'
// callouts made by tapping a chip): when a failure's alert comes, three
// callouts under the game's bar, the right one among two others; a tap
// makes it (sim/failures/engine.ts checks it and its time). One call: they
// go at the first tap, right or wrong, the debrief saying which (decided 19
// Nov 2026, the user), or after a few seconds.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { detent } from "@/components/flightgame/haptics";
import { RADIUS, SPACING, UI } from "@/components/flightgame/theme";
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
        CALLOUT
      </Text>
      <View style={styles.row}>
        {chips.map((id) => (
          <Pressable
            key={id}
            onPress={() => {
              detent();
              onTap(id);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Callout: ${CALLOUT_TEXT[id]}`}
            style={({ pressed }) => [styles.chip, compact && styles.chipCompact, pressed && styles.pressed]}
            hitSlop={4}
          >
            <Text style={[styles.text, compact && styles.textCompact]} numberOfLines={1}>
              {CALLOUT_TEXT[id]}
            </Text>
          </Pressable>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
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
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: SPACING.sm,
  },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: UI.glassEdge,
    backgroundColor: UI.hint,
  },
  chipCompact: {
    minHeight: 32,
    paddingHorizontal: SPACING.sm + 2,
  },
  pressed: {
    backgroundColor: UI.glassPressed,
  },
  text: {
    color: UI.text,
    fontSize: 14,
    fontWeight: "700",
  },
  textCompact: {
    fontSize: 12,
  },
});
