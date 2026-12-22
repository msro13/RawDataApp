import React, { useState } from "react";
import { DropdownMenu, DropdownMenuItem, Host, IconButton, SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from "@expo/ui/jetpack-compose";

import { semantics } from "@expo/ui/jetpack-compose/modifiers";

import { INK } from "../theme";
import type { Modes, Options } from "./ReplayTools.types";

export { PlaybackButtons } from "./PlaybackButtons";

export function ReplayMode({ technical, change }: Modes) {
  return (
    <Host colorScheme="dark" style={{ width: 200, height: 48 }}>
      <SingleChoiceSegmentedButtonRow>
        {["Technical", "Cinematic"].map((name, i) => (
          <SegmentedButton key={name} selected={technical === (i === 0)} onClick={() => change(i === 0)}>
            <SegmentedButton.Label><Text>{name}</Text></SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}

export function ReplayMenu({ actions }: Options) {
  const [open, setOpen] = useState(false);
  return (
    <Host colorScheme="dark" style={{ width: 44, height: 44 }}>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
        <DropdownMenu.Trigger>
          <IconButton modifiers={[semantics({ contentDescription: "Replay options" })]} onClick={() => setOpen(true)}><Text color={INK.text}>•••</Text></IconButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {actions.map(a => (
            <DropdownMenuItem key={a.label} onClick={() => { setOpen(false); a.run(); }}>
              <DropdownMenuItem.Text><Text>{a.label}</Text></DropdownMenuItem.Text>
            </DropdownMenuItem>
          ))}
        </DropdownMenu.Items>
      </DropdownMenu>
    </Host>
  );
}
