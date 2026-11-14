// The dropdown and the segmented control on iOS: SwiftUI's menu picker
// (the system's pop-up menu) and segmented picker, in the dark scheme.
// With no value yet (null), the menu shows its placeholder, an option of
// its own until one is chosen (a menu picker with no selection shows an
// empty button), and the segmented picker lights no segment.
import React from "react";
import { StyleSheet, View } from "react-native";
import { Host, Picker, Text as SwiftText } from "@expo/ui/swift-ui";
import { labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";

import { HOME, SPACING } from "@/components/flightgame/theme";

import type { ChoiceProps } from "./Choice.types";

const NONE = ""; // the placeholder's tag

export function Dropdown<T extends string>({ value, options, onChange, labelOf = (v) => v, placeholder = "Choose" }: ChoiceProps<T>) {
  return (
    <View style={styles.field}>
      <Host colorScheme="dark" matchContents>
        <Picker<string>
          selection={value ?? NONE}
          onSelectionChange={(v) => {
            if (v !== NONE) onChange(v as T);
          }}
          modifiers={[pickerStyle("menu"), labelsHidden()]}
        >
          {value === null ? <SwiftText modifiers={[tag(NONE)]}>{placeholder}</SwiftText> : null}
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
      <Picker<string | null>
        selection={value}
        onSelectionChange={(v) => {
          if (v !== null) onChange(v as T);
        }}
        modifiers={[pickerStyle("segmented"), labelsHidden()]}
      >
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
