// The report card's way out on iOS: a round Liquid Glass button with an SF
// Symbol cross, as the game's own (GameButtons.ios.tsx); a blur before iOS
// 26, solid with Reduce Transparency (components/ios/Glass.tsx). Same props
// and place as CloseButton.tsx.
import React from "react";
import { SymbolView } from "expo-symbols";

import { UI } from "@/components/flightgame/theme";
import { GlassButton } from "@/components/ios/Glass";

import { CLOSE_SIZE, type CloseButtonProps } from "./CloseButton.types";

export default function CloseButton({ onPress, label = "Exit", style }: CloseButtonProps) {
  return (
    <GlassButton
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={12}
      scheme="dark"
      radius={CLOSE_SIZE / 2}
      containerStyle={style}
      style={{ width: CLOSE_SIZE, height: CLOSE_SIZE, alignItems: "center", justifyContent: "center" }}
    >
      <SymbolView name="xmark" size={CLOSE_SIZE * 0.46} tintColor={UI.text} weight="semibold" />
    </GlassButton>
  );
}
