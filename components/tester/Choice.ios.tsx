// The dropdown on iOS: SwiftUI's menu picker (the system's pop-up menu), in
// the dark scheme, white. With no value yet (null), the menu shows its
// placeholder, an option of its own until one is chosen (a menu picker with
// no selection shows an empty button). The segmented control is the app's
// own (Segmented.tsx).
import React from "react";
import { StyleSheet, View } from "react-native";
import { Host, Picker, Text as SwiftText } from "@expo/ui/swift-ui";
import { labelsHidden, pickerStyle, tag, tint } from "@expo/ui/swift-ui/modifiers";

import { HOME, INK, SPACING } from "@/components/flightgame/theme";

import type { ChoiceProps } from "./Choice.types";

export { Segmented } from "./Segmented";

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
          modifiers={[pickerStyle("menu"), labelsHidden(), tint(HOME.text)]}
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

const styles = StyleSheet.create({
  field: {
    minHeight: INK.fieldHeight,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingHorizontal: SPACING.sm,
    borderRadius: INK.fieldHeight / 2,
    backgroundColor: HOME.card,
  },
});
