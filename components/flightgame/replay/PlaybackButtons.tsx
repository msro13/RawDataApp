import React from "react";
import { Pressable, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { INK } from "../theme";
import type { Transport } from "./ReplayTools.types";

export function PlaybackButtons({ playing, ended, toggle, restart, touchdown }: Transport) {
  const button = (name: React.ComponentProps<typeof MaterialIcons>["name"], label: string, press: () => void, size = 25) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press}
      style={({ pressed }) => ({ width: 48, height: 48, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
      <MaterialIcons name={name} color={INK.text} size={size} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", gap: 7 }}>
      {button("skip-previous", "Restart replay", restart)}
      {button(playing ? "pause" : ended ? "replay" : "play-arrow", playing ? "Pause replay" : ended ? "Play again" : "Play replay", toggle, 36)}
      {button("flight-land", "Jump to touchdown", touchdown)}
    </View>
  );
}
