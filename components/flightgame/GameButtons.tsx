// The game's buttons: the PFD/ND swap, sound, reset and close, in the top
// bar (in landscape, in the PFD's corner or under the ND). Glass circles
// with Material icons (the swap names the other display), brighter while
// pressed. (iOS: GameButtons.ios.tsx.)
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { PFD_FONT_BOLD, UI } from "@/components/flightgame/theme";

import type { GameButtonsProps } from "./GameButtons.types";

type Icon = React.ComponentProps<typeof MaterialIcons>["name"];

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound, display, onToggleDisplay }: GameButtonsProps) {
  const button = (icon: Icon | { text: string }, label: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: pressed ? UI.glassPressed : UI.glass,
        },
      ]}
    >
      {typeof icon === "string" ? (
        <MaterialIcons name={icon} size={size * 0.62} color={UI.text} />
      ) : (
        <Text style={[styles.text, { fontSize: size * (icon.text.length > 2 ? 0.3 : 0.36) }]}>{icon.text}</Text>
      )}
    </Pressable>
  );
  const other = display === "ND" ? "PFD" : "ND";
  return (
    <View style={styles.buttons}>
      {onToggleDisplay && button({ text: other }, `Show the ${other}`, onToggleDisplay)}
      {button(muted ? "volume-off" : "volume-up", muted ? "Sound on" : "Sound off", onToggleSound)}
      {button("replay", "Reset", onReset)}
      {button("close", "Close", onClose)}
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 5, // as on iOS: three buttons in the FMA's column
    padding: 5,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: UI.glassEdge,
  },
  text: {
    color: UI.text,
    fontFamily: PFD_FONT_BOLD,
  },
});
