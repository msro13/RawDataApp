// The game's buttons on iOS: Liquid Glass circles with SF Symbols (the
// PFD/ND swap names the other display), grouped so the glass blends between
// them. Same layout as GameButtons.tsx.
import React from "react";
import { StyleSheet, Text } from "react-native";
import { GlassContainer } from "expo-glass-effect";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { GlassButton } from "@/components/ios/Glass";
import { PFD_FONT_BOLD } from "@/components/flightgame/theme";

import type { GameButtonsProps } from "./GameButtons.types";

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound, display, onToggleDisplay }: GameButtonsProps) {
  const button = (symbol: SFSymbol | { text: string }, label: string, onPress: () => void) => (
    <GlassButton
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={10}
      scheme="dark"
      radius={size / 2}
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      {typeof symbol === "string" ? (
        <SymbolView name={symbol} size={size * 0.5} tintColor="#fff" weight="semibold" />
      ) : (
        <Text style={[styles.text, { fontSize: size * (symbol.text.length > 2 ? 0.3 : 0.36) }]}>{symbol.text}</Text>
      )}
    </GlassButton>
  );
  const other = display === "ND" ? "PFD" : "ND";
  return (
    <GlassContainer spacing={6} style={styles.buttons}>
      {onToggleDisplay && button({ text: other }, `Show the ${other}`, onToggleDisplay)}
      {button(muted ? "speaker.slash.fill" : "speaker.wave.2.fill", muted ? "Sound on" : "Sound off", onToggleSound)}
      {button("arrow.counterclockwise", "Reset", onReset)}
      {button("xmark", "Close", onClose)}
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
  text: {
    color: "#fff",
    fontFamily: PFD_FONT_BOLD,
  },
});
