// A few choices side by side, one of them chosen: the chosen one white with
// black text on a dark track, as the interview's chips (components/ui/Ink.tsx),
// equal widths so they stay on one line. The same on every platform since 11
// Dec 2026 (iOS had SwiftUI's segmented picker, which keeps its own greys).
// With no value yet (null), none is lit.
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { INK } from "@/components/flightgame/theme";

import type { ChoiceProps } from "./Choice.types";

export function Segmented<T extends string>({ value, options, label, onChange, labelOf = (v) => v }: ChoiceProps<T>) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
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
            style={({ pressed }) => [styles.segment, on ? styles.on : pressed && styles.pressed]}
          >
            <Text style={[styles.text, on && styles.textOn]} numberOfLines={1}>
              {labelOf(o)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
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
});
