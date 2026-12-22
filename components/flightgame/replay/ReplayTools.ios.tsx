import React from "react";
import { Button, Host, Image, Menu, Picker, Text } from "@expo/ui/swift-ui";
import { accessibilityLabel, frame, labelsHidden, pickerStyle, tag, tint } from "@expo/ui/swift-ui/modifiers";

import { INK } from "../theme";
import type { Modes, Options } from "./ReplayTools.types";

export { PlaybackButtons } from "./PlaybackButtons";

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
