// The game's buttons: sound, reset and close, in the top bar (in landscape,
// in the PFD's corner). Glass circles with Material icons, brighter while
// pressed. (iOS: GameButtons.ios.tsx.)
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { UI } from "@/components/flightgame/theme";

import type { GameButtonsProps } from "./GameButtons.types";

type Icon = React.ComponentProps<typeof MaterialIcons>["name"];

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound }: GameButtonsProps) {
  const button = (icon: Icon, label: string, onPress: () => void) => (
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
      <MaterialIcons name={icon} size={size * 0.62} color={UI.text} />
    </Pressable>
  );
  return (
    <View style={styles.buttons}>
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
});
