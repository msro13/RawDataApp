// The report card's way out on iOS: a round SwiftUI button in Liquid Glass
// with an SF Symbol cross, as the game's own (GameButtons.ios.tsx); the
// system's blur before iOS 26. Same props and place as CloseButton.tsx.
import React from "react";

import { NativeButton } from "@/components/ios/NativeButton";

import { CLOSE_SIZE, type CloseButtonProps } from "./CloseButton.types";

const SLOP = { x: 10, y: 10 };

export default function CloseButton({ onPress, icon = "close", size = CLOSE_SIZE, label = "Exit", style }: CloseButtonProps) {
  return (
    <NativeButton
      look="glass"
      round
      symbol={icon === "share" ? "square.and.arrow.up" : "xmark"}
      symbolSize={size * 0.42}
      label={label}
      haptic
      slop={SLOP}
      onPress={onPress}
      style={[{ width: size, height: size }, style]}
    />
  );
}
