// The interview's screen on iOS: the room under the composer grows with
// the keyboard, frame by frame (Reanimated's keyboard height, on the UI
// thread), less the gap between the screen's bottom and the window's (an
// iPad's form sheet floats above it), as the sign-in sheet's KeyboardRoom
// does (KeyboardAvoidingView mis-measures in a modal sheet).
import React, { useRef } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import type { KeyboardScreenProps } from "./KeyboardScreen.types";

export default function KeyboardScreen({ rest, style, children }: KeyboardScreenProps) {
  const keyboard = useAnimatedKeyboard();
  const { height } = useWindowDimensions();
  const gap = useSharedValue(0);
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const room = useAnimatedStyle(() => ({ height: Math.max(rest, keyboard.height.get() - gap.get()) }));
  return (
    <View
      ref={ref}
      style={[{ flex: 1 }, style]}
      onLayout={() => ref.current?.measureInWindow((_x, y, _w, h) => gap.set(Math.max(0, height - (y + h))))}>
      {children}
      <Animated.View style={room} />
    </View>
  );
}
