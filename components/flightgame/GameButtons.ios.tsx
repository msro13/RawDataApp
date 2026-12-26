// The game's buttons on iOS: SwiftUI's, round, in Liquid Glass with SF
// Symbols (the system's blur before iOS 26); the glass red while a button
// asks for its second tap. Same layout as GameButtons.tsx.
import React from "react";
import { StyleSheet, View } from "react-native";
import type { SFSymbol } from "expo-symbols";

import { UI } from "@/components/flightgame/theme";
import { NativeButton } from "@/components/ios/NativeButton";

import type { GameButtonsProps } from "./GameButtons.types";

const GAP = 5;
const SLOP = { x: GAP / 2, y: 7 }; // up to the next button, never over it

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound, onJoystick, asking }: GameButtonsProps) {
  const button = (symbol: SFSymbol, label: string, onPress: () => void, hot = false) => (
    <NativeButton
      look="glass"
      round
      symbol={symbol}
      symbolSize={size * 0.46}
      fill={hot ? UI.danger : undefined}
      label={hot ? `${label}: tap again to confirm` : label}
      haptic
      slop={SLOP}
      onPress={onPress}
      style={{ width: size, height: size }}
    />
  );
  return (
    <View style={styles.buttons}>
      {button(muted ? "speaker.slash.fill" : "speaker.wave.2.fill", muted ? "Sound on" : "Sound off", onToggleSound)}
      {button("arrow.counterclockwise", "Reset", onReset, asking === "reset")}
      {onJoystick && button("gamecontroller.fill", "Controller setup", onJoystick)}
      {button("xmark", "Close", onClose, asking === "close")}
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: GAP,
    padding: 5,
  },
});
