// The switch on iOS: SwiftUI's own, in its own green.
import React from "react";
import { Host, Toggle as SwiftToggle } from "@expo/ui/swift-ui";
import { labelsHidden } from "@expo/ui/swift-ui/modifiers";

import { useColorScheme } from "@/components/ui/scheme";

import type { ToggleProps } from "./Toggle.types";

export default function Toggle({ value, onChange, label }: ToggleProps) {
  const scheme = useColorScheme();
  return (
    <Host colorScheme={scheme} matchContents ignoreSafeArea="all" alignment="trailing">
      <SwiftToggle isOn={value} onIsOnChange={onChange} label={label} modifiers={[labelsHidden()]} />
    </Host>
  );
}
