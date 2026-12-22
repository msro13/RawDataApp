// The reply bar's + on iOS: the system's pop-up menu.
import React from "react";
import { Button, Host, Image, Menu } from "@expo/ui/swift-ui";
import { accessibilityLabel, contentShape, disabled, foregroundStyle, frame, shapes } from "@expo/ui/swift-ui/modifiers";

import { INK } from "@/components/flightgame/theme";

import type { MoreMenuProps } from "./MoreMenu.types";

export default function MoreMenu({ items, size }: MoreMenuProps) {
  return (
    <Host colorScheme="dark" alignment="center" ignoreSafeArea="all" style={{ width: size, height: size }}>
      <Menu
        label={<Image systemName="plus" size={22} modifiers={[foregroundStyle(INK.text), frame({ width: size, height: size }), contentShape(shapes.rectangle())]} />}
        modifiers={[accessibilityLabel("More")]}
      >
        {items.map((i) => (
          <Button key={i.label} label={i.label} systemImage={i.icon} onPress={i.onPress} modifiers={[disabled(!!i.disabled)]} />
        ))}
      </Menu>
    </Host>
  );
}
