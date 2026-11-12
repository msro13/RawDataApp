// The dropdown and the segmented control on iOS: SwiftUI's menu picker
// (the system's pop-up menu) and segmented picker, in the dark scheme.
import React from "react";
import { StyleSheet, View } from "react-native";
import { Host, Picker, Text as SwiftText } from "@expo/ui/swift-ui";
import { labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";

import { HOME, SPACING } from "@/components/flightgame/theme";

import type { ChoiceProps } from "./Choice.types";

export function Dropdown<T extends string>({ value, options, onChange, labelOf = (v) => v }: ChoiceProps<T>) {
  return (
    <View style={styles.field}>
      <Host colorScheme="dark" matchContents>
        <Picker selection={value} onSelectionChange={(v) => onChange(v as T)} modifiers={[pickerStyle("menu"), labelsHidden()]}>
          {options.map((o) => (
            <SwiftText key={o} modifiers={[tag(o)]}>
              {labelOf(o)}
            </SwiftText>
          ))}
        </Picker>
      </Host>
    </View>
  );
}

export function Segmented<T extends string>({ value, options, onChange, labelOf = (v) => v }: ChoiceProps<T>) {
  return (
    <Host colorScheme="dark" matchContents={{ vertical: true }}>
      <Picker selection={value} onSelectionChange={(v) => onChange(v as T)} modifiers={[pickerStyle("segmented"), labelsHidden()]}>
        {options.map((o) => (
          <SwiftText key={o} modifiers={[tag(o)]}>
            {labelOf(o)}
          </SwiftText>
        ))}
      </Picker>
    </Host>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 52,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingHorizontal: SPACING.sm,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
  },
});
