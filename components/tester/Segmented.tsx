// A few choices side by side, one of them chosen: iOS's segmented control as
// the web and Android draw it (iOS has SwiftUI's, Segmented.ios.tsx), equal
// widths so they stay on one line. With no value yet (null), none is lit.
// Compact: a small one as wide as its words, to sit on a line of text.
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
            hitSlop={compact ? 6 : { top: 5, bottom: 5 }}
            style={({ pressed }) => [styles.segment, compact && styles.segmentCompact, on ? styles.on : pressed && styles.pressed]}
          >
            <Text style={[styles.text, compact && styles.textCompact, on && styles.textOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {labelOf(o)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 20,
    backgroundColor: INK.raised,
  },
  segment: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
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
    backgroundColor: HOME.segment,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.14)",
  },
  text: {
    color: INK.text,
    fontSize: 15,
    fontWeight: "500",
  },
  textOn: {
    fontWeight: "600",
  },
}));
