// The interview's screen with its composer at the bottom, on the web: it has
// no keyboard of its own to make room for, so the room under the content is
// the inset only. KeyboardScreen.native.tsx follows the keyboard.
import React from "react";
import { View } from "react-native";

import type { KeyboardScreenProps } from "./KeyboardScreen.types";

export default function KeyboardScreen({ rest, style, children }: KeyboardScreenProps) {
  return (
    <View style={[{ flex: 1 }, style]}>
      {children}
      <View style={{ height: rest }} />
    </View>
  );
}
