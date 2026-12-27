// A few choices side by side, one of them chosen: the chosen one white with
// black text on a dark track, as the interview's chips (components/ui/Ink.tsx),
// equal widths so they stay on one line. The same on every platform since 11
// Dec 2026 (iOS had SwiftUI's segmented picker, which keeps its own greys).
// With no value yet (null), none is lit. Compact: a small pill as wide as its
// words, to sit on a line of text (Home's aircraft switch).
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { lookStyles } from "@/components/ui/scheme";

import type { ChoiceProps } from "./Choice.types";

export function Segmented<T extends string>({
  value,
  options,
  label,
  onChange,
  labelOf = (v) => v,
  compact = false,
}: ChoiceProps<T> & { compact?: boolean }) {
  const styles = useStyles();
  return (
    <View style={[styles.track, compact && styles.trackCompact]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => {
              if (on) return;
              if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
              onChange(o);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            hitSlop={compact ? 6 : undefined}
            style={({ pressed }) => [styles.segment, compact && styles.segmentCompact, on ? styles.on : pressed && styles.pressed]}
          >
            <Text style={[styles.text, compact && styles.textCompact, on && styles.textOn]} numberOfLines={1}>
              {labelOf(o)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 24,
    backgroundColor: INK.raised,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },
  trackCompact: {
    flexShrink: 0,
    padding: 3,
    borderRadius: 18,
  },
  segmentCompact: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    minHeight: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  textCompact: {
    fontSize: 14,
  },
  pressed: {
    backgroundColor: INK.raisedPressed,
  },
  on: {
    backgroundColor: INK.button,
  },
  text: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "500",
  },
  textOn: {
    color: INK.onButton,
    fontWeight: "600",
  },
}));
