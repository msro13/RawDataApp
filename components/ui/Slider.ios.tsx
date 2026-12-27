// The slider on iOS: SwiftUI's, tinted the app's sky blue, in the dark scheme.
// Same props as Slider.tsx; onChange only when the stepped value changes.
import React from "react";
import { Host, Slider as SwiftSlider } from "@expo/ui/swift-ui";
import { tint } from "@expo/ui/swift-ui/modifiers";

import { useColorScheme, useLook } from "@/components/ui/scheme";

import { valueAt, type SliderProps } from "./Slider.types";

export default function Slider({ value, min, max, step, onChange }: SliderProps) {
  const { HOME } = useLook();
  const scheme = useColorScheme();
  return (
    <Host colorScheme={scheme} matchContents={{ vertical: true }} style={{ minHeight: 44 }}>
      <SwiftSlider
        value={value}
        min={min}
        max={max}
        step={step}
        modifiers={[tint(HOME.sky)]}
        onValueChange={(raw) => {
          const v = valueAt((raw - min) / (max - min), min, max, step);
          if (v !== value) onChange(v);
        }}
      />
    </Host>
  );
}
