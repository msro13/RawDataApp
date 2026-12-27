// The report card's way out (13 Dec 2026, the user: Exit as a round glass
// button with a cross at the card's top-left, Replay in its place at the
// card's foot). A glass circle, as the game's own buttons
// (GameButtons.tsx); Liquid Glass on iOS (CloseButton.ios.tsx).
import React from "react";
import { Pressable, StyleSheet } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { useLook } from "@/components/ui/scheme";

import { CLOSE_SIZE, type CloseButtonProps } from "./CloseButton.types";

export default function CloseButton({ onPress, icon = "close", size = CLOSE_SIZE, label = "Exit", style }: CloseButtonProps) {
  const { GLASS_BUTTON } = useLook();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, { width: size, height: size, borderRadius: size / 2 }, { backgroundColor: pressed ? GLASS_BUTTON.pressed : GLASS_BUTTON.fill, borderColor: GLASS_BUTTON.edge }, style]}
    >
      <MaterialIcons name={icon === "share" ? "ios-share" : "close"} size={size * (icon === "share" ? 0.5 : 0.58)} color={GLASS_BUTTON.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
});
