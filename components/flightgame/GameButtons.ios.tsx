// The game's buttons on iOS: Liquid Glass circles with SF Symbols, grouped
// so the glass blends between them; the glass tinted red while a button
// asks for its second tap. Same layout as GameButtons.tsx.
import React from "react";
import { StyleSheet } from "react-native";
import { GlassContainer } from "expo-glass-effect";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { UI } from "@/components/flightgame/theme";
import { GlassButton } from "@/components/ios/Glass";

import type { GameButtonsProps } from "./GameButtons.types";

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound, asking }: GameButtonsProps) {
  const button = (symbol: SFSymbol, label: string, onPress: () => void, hot = false) => (
    <GlassButton
      onPress={onPress}
      accessibilityLabel={hot ? `${label}: tap again to confirm` : label}
      hitSlop={10}
      scheme="dark"
      tint={hot ? UI.danger : undefined}
      radius={size / 2}
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <SymbolView name={symbol} size={size * 0.5} tintColor="#fff" weight="semibold" />
    </GlassButton>
  );
  return (
    <GlassContainer spacing={6} style={styles.buttons}>
      {button(muted ? "speaker.slash.fill" : "speaker.wave.2.fill", muted ? "Sound on" : "Sound off", onToggleSound)}
      {button("arrow.counterclockwise", "Reset", onReset, asking === "reset")}
      {button("xmark", "Close", onClose, asking === "close")}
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
