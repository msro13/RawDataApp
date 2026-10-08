// The game's buttons on iOS: Liquid Glass circles with SF Symbols, grouped
// so the glass blends between them. Same layout as GameButtons.tsx.
import React from "react";
import { StyleSheet } from "react-native";
import { GlassContainer } from "expo-glass-effect";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { GlassButton } from "@/components/ios/Glass";

import type { GameButtonsProps } from "./GameButtons.types";

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound }: GameButtonsProps) {
  const button = (symbol: SFSymbol, label: string, onPress: () => void) => (
    <GlassButton
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={10}
      scheme="dark"
      radius={size / 2}
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <SymbolView name={symbol} size={size * 0.5} tintColor="#fff" weight="semibold" />
    </GlassButton>
  );
  return (
    <GlassContainer spacing={6} style={styles.buttons}>
      {button("arrow.counterclockwise", "Reset", onReset)}
      {button("xmark", "Close", onClose)}
      {button(muted ? "speaker.slash.fill" : "speaker.wave.2.fill", muted ? "Sound on" : "Sound off", onToggleSound)}
    </GlassContainer>
  );
}

const styles = StyleSheet.create({
  buttons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 5,
    padding: 5,
  },
});
