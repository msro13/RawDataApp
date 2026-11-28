// Two ways to pick one value, on the dark sheet: a dropdown (a field that
// opens its list under it) and a segmented control. iOS has native ones
// (Choice.ios.tsx: a SwiftUI menu and segmented picker), same props. With
// no value yet (null) the dropdown shows its placeholder and no segment is
// lit, so an answer is the tester's own (the onboarding: a preselected
// aircraft and seat would be recorded for whoever taps straight through).
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, SPACING } from "@/components/flightgame/theme";

import type { ChoiceProps } from "./Choice.types";

export function Dropdown<T extends string>({ value, options, label, onChange, labelOf = (v) => v, placeholder = "Choose" }: ChoiceProps<T>) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value === null ? "not chosen" : labelOf(value)}`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Text style={[styles.value, value === null && styles.placeholder]}>{value === null ? placeholder : labelOf(value)}</Text>
        <MaterialIcons name={open ? "expand-less" : "expand-more"} size={24} color={HOME.text2} />
      </Pressable>
      {open && (
        <View style={styles.list} accessibilityRole="menu">
          {options.map((o, i) => (
            <Pressable
              key={o}
              onPress={() => {
                onChange(o);
                setOpen(false);
              }}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: o === value }}
              style={({ pressed }) => [styles.option, i > 0 && styles.separator, pressed && styles.pressed]}
            >
              <Text style={styles.optionText}>{labelOf(o)}</Text>
              {o === value ? <MaterialIcons name="check" size={20} color={HOME.accent} /> : null}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function Segmented<T extends string>({ value, options, label, onChange, labelOf = (v) => v }: ChoiceProps<T>) {
  return (
    <View style={styles.segments} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          accessibilityRole="radio"
          accessibilityState={{ checked: o === value }}
          style={[styles.segment, o === value && styles.segmentOn]}
        >
          <Text style={[styles.segmentText, o === value && styles.segmentTextOn]}>{labelOf(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: SPACING.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
  },
  pressed: {
    backgroundColor: HOME.cardPressed,
  },
  value: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  placeholder: {
    color: HOME.text2,
    fontWeight: "400",
  },
  list: {
    marginTop: SPACING.sm,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 46,
    paddingHorizontal: SPACING.lg,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  optionText: {
    color: HOME.text,
    fontSize: 17,
  },
  segments: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    borderCurve: "continuous",
  },
  segmentOn: {
    backgroundColor: HOME.fieldEdge,
  },
  segmentText: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "600",
  },
  segmentTextOn: {
    color: HOME.text,
  },
});
