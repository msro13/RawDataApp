// The report card's way out (13 Dec 2026, the user: Exit as a round glass
// button with a cross at the card's top-left, Replay in its place at the
// card's foot). The game's dark glass circle, as its own buttons
// (GameButtons.tsx); Liquid Glass on iOS (CloseButton.ios.tsx).
import React from "react";
import { Pressable, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { UI } from "@/components/flightgame/theme";

import { CLOSE_SIZE, type CloseButtonProps } from "./CloseButton.types";

export default function CloseButton({ onPress, icon = "close", size = CLOSE_SIZE, label = "Exit", style }: CloseButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, { width: size, height: size, borderRadius: size / 2 }, { backgroundColor: pressed ? UI.glassPressed : UI.glass }, style]}
    >
      <MaterialIcons name={icon === "share" ? "ios-share" : "close"} size={size * (icon === "share" ? 0.5 : 0.58)} color={UI.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: UI.glassEdge,
    alignItems: "center",
    justifyContent: "center",
  },
});
