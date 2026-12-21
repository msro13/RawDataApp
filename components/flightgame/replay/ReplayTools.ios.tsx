import React from "react";
import { Button, Host, HStack, Image, Menu, Picker, Text } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle, frame, labelsHidden, pickerStyle, tag, tint } from "@expo/ui/swift-ui/modifiers";

import { INK } from "../theme";
import type { Modes, Options, Transport } from "./ReplayTools.types";

export function ReplayMode({ technical, change }: Modes) {
  return (
    <Host colorScheme="dark" style={{ width: 194, height: 36 }}>
      <Picker selection={technical ? 0 : 1} onSelectionChange={(value) => change(value === 0)}
        modifiers={[pickerStyle("segmented"), labelsHidden(), accessibilityLabel("Replay display")]}>
        <Text modifiers={[tag(0)]}>Technical</Text>
        <Text modifiers={[tag(1)]}>Cinematic</Text>
      </Picker>
    </Host>
  );
}

export function ReplayMenu({ actions }: Options) {
  return (
    <Host colorScheme="dark" style={{ width: 44, height: 44 }}>
      <Menu label={<Image systemName="ellipsis" size={20} modifiers={[frame({ width: 44, height: 44 })]} />}
        modifiers={[tint(INK.text), accessibilityLabel("Replay options")]}>
        {actions.map(a => <Button key={a.label} label={a.label} systemImage={a.icon} onPress={a.run} />)}
      </Menu>
    </Host>
  );
}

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
