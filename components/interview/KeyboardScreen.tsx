// The interview's screen with its composer at the bottom: off iOS the
// window itself makes room for the keyboard (Android resizes it, the web
// has none of its own), so the room under the content is the inset only.
// KeyboardScreen.ios.tsx follows the keyboard.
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
