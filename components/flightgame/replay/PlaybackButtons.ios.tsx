import React from "react";
import { Button, Host, HStack, Image } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle, frame } from "@expo/ui/swift-ui/modifiers";

import { INK } from "../theme";
import type { Transport } from "./ReplayTools.types";

export function PlaybackButtons({ playing, ended, toggle, restart, touchdown }: Transport) {
  const button = (icon: React.ComponentProps<typeof Image>["systemName"], label: string, press: () => void, size = 20) => (
    <Button onPress={press} modifiers={[buttonStyle("plain"), accessibilityLabel(label)]}>
      <Image systemName={icon} size={size} color={INK.text} modifiers={[frame({ width: 46, height: 48 })]} />
    </Button>
  );
  return (
    <Host colorScheme="dark" style={{ width: 158, height: 48 }}>
      <HStack spacing={10}>
        {button("backward.end.fill", "Restart replay", restart)}
        {button(playing ? "pause.fill" : ended ? "arrow.counterclockwise" : "play.fill",
          playing ? "Pause replay" : ended ? "Play again" : "Play replay", toggle, 29)}
        {button("airplane.arrival", "Jump to touchdown", touchdown)}
      </HStack>
    </Host>
  );
}
