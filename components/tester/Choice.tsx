// Two ways to pick one value, on black: a dropdown (a field that opens its
// list under it) and a segmented control (Segmented.tsx). iOS has the
// system's pop-up menu for the dropdown (Choice.ios.tsx), same props. With
// no value yet (null) the dropdown shows its placeholder and no segment is
// lit, so an answer is the tester's own (the onboarding: a preselected
// aircraft and seat would be recorded for whoever taps straight through).
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";

import type { ChoiceProps } from "./Choice.types";

export { Segmented } from "./Segmented";

export function Dropdown<T extends string>({ value, options, label, onChange, labelOf = (v) => v, placeholder = "Choose", inset }: ChoiceProps<T>) {
  const { HOME } = useLook();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value === null ? "not chosen" : labelOf(value)}`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.field, inset && styles.inset, pressed && styles.pressed]}
      >
        <Text style={[styles.value, value === null && styles.placeholder]}>{value === null ? placeholder : labelOf(value)}</Text>
        <MaterialIcons name="unfold-more" size={20} color={HOME.text2} />
      </Pressable>
      {open && (
        <View style={[styles.list, inset && styles.listInset]} accessibilityRole="menu">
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
              {o === value ? <MaterialIcons name="check" size={20} color={HOME.sky} /> : null}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: INK.fieldHeight,
    paddingHorizontal: 20,
    borderRadius: INK.fieldHeight / 2,
    backgroundColor: HOME.card,
  },
  inset: {
    minHeight: 48,
    paddingHorizontal: SPACING.lg,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
  },
  pressed: {
    backgroundColor: HOME.cardPressed,
  },
  value: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "500",
  },
  placeholder: {
    color: HOME.text2,
    fontWeight: "400",
  },
  list: {
    marginTop: SPACING.sm,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
  },
  listInset: {
    borderRadius: INK.insetRadius,
    backgroundColor: HOME.field,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: 20,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  optionText: {
    color: HOME.text,
    fontSize: 17,
  },
}));
