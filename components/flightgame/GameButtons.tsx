// The game's buttons: sound, reset and close, in the top bar (in landscape,
// in the PFD's corner). Glass circles with Material icons, brighter while
// pressed; dark over the windshield's sky, so the icons read on it; red
// while one asks for its second tap. (iOS: GameButtons.ios.tsx.)
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { COLORS, UI } from "@/components/flightgame/theme";

import type { GameButtonsProps } from "./GameButtons.types";

type Icon = React.ComponentProps<typeof MaterialIcons>["name"];

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound, onJoystick, asking, onSky }: GameButtonsProps) {
  const button = (icon: Icon, label: string, onPress: () => void, hot = false) => (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={hot ? `${label}: tap again to confirm` : label}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: hot ? UI.danger : pressed ? UI.glassPressed : onSky ? UI.barGlass : UI.glass,
        },
      ]}
    >
      <MaterialIcons name={icon} size={size * 0.62} color={hot ? COLORS.white : UI.text} />
    </Pressable>
  );
  return (
    <View style={styles.buttons}>
      {onJoystick && button("sports-esports", "Joystick setup", onJoystick)}
      {button(muted ? "volume-off" : "volume-up", muted ? "Sound on" : "Sound off", onToggleSound)}
      {button("replay", "Reset", onReset, asking === "reset")}
      {button("close", "Close", onClose, asking === "close")}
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
});
