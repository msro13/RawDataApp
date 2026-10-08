// The game's buttons in the PFD's corner: reset and close, sound below.
// (iOS: GameButtons.ios.tsx.)
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import type { GameButtonsProps } from "./GameButtons.types";

export default function GameButtons({ size, muted, onReset, onClose, onToggleSound }: GameButtonsProps) {
  const btnStyle = [styles.iconBtn, { width: size, height: size, borderRadius: size / 2 }];
  const iconStyle = [styles.iconText, { fontSize: size * 0.54 }];
  return (
    <View style={styles.buttons}>
      <TouchableOpacity style={btnStyle} onPress={onReset} hitSlop={10}>
        <Text style={iconStyle}>⟲</Text>
      </TouchableOpacity>
      <TouchableOpacity style={btnStyle} onPress={onClose} hitSlop={10}>
        <Text style={iconStyle}>✕</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={btnStyle}
        onPress={onToggleSound}
        hitSlop={10}
        accessibilityLabel={muted ? "Sound on" : "Sound off"}
      >
        <MaterialIcons name={muted ? "volume-off" : "volume-up"} size={size * 0.62} color="#fff" />
      </TouchableOpacity>
    </View>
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
  iconBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  iconText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
