// The segmented control on iOS: SwiftUI's segmented picker (21 Dec 2026, the
// user: native components everywhere; from 11 Dec 2026 until then the app's
// own on every platform). Same props as Segmented.tsx.
import React from "react";
import { Host, Picker, Text } from "@expo/ui/swift-ui";
import { labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";

import { useColorScheme } from "@/components/ui/scheme";

import type { ChoiceProps } from "./Choice.types";

const NONE = ""; // no segment lit while nothing is chosen

export function Segmented<T extends string>({ value, options, label, onChange, labelOf = (v) => v, compact = false }: ChoiceProps<T> & { compact?: boolean }) {
  const scheme = useColorScheme();
  return (
    <Host colorScheme={scheme} alignment="center" ignoreSafeArea="all" {...(compact ? { matchContents: true } : { style: { height: 44 } })}>
      <Picker<string>
        label={label}
        selection={value ?? NONE}
        onSelectionChange={(v) => {
          if (v !== value) onChange(v as T);
        }}
        modifiers={[pickerStyle("segmented"), labelsHidden()]}
      >
        {options.map((o) => (
          <Text key={o} modifiers={[tag(o)]}>
            {labelOf(o)}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}
