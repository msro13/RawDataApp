// The switch on the web and Android, green when on as iOS draws its own
// (Toggle.ios.tsx).
import React from "react";
import { Platform, Switch } from "react-native";

import { HOME, INK } from "@/components/flightgame/theme";

import type { ToggleProps } from "./Toggle.types";

// The web's switch has a colour of its own for the thumb.
const WEB_THUMB = Platform.OS === "web" ? { activeThumbColor: INK.text, thumbColor: INK.text } : {};

export default function Toggle({ value, onChange, label }: ToggleProps) {
  return <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: HOME.green, false: INK.raisedPressed }} {...WEB_THUMB} />;
}
