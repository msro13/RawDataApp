// The interview's screen on iOS and Android: the room under the composer
// grows with the keyboard, frame by frame (Reanimated's keyboard height, on
// the UI thread). Android draws edge to edge (React Native 0.81 and later),
// so its window no longer shrinks for the keyboard: it needs the room too
// (15 Dec 2026).
//
// The screen's foot is the sheet's, and an iPhone's modal sheet reaches the
// window's foot, so the room is the keyboard's whole height (where an
// iPad's sheet floats above the foot, the room is more than it needs, never
// less). It once took off the gap measured between the screen's foot
// and the window's (measureInWindow), but in a native modal React Native
// measures from the sheet's top, not the window's (react-native-screens
// sends no offset for it): the gap came out as the sheet's top margin and
// the keyboard covered the composer by as much (13 Dec 2026, the user's
// screenshot on iOS 26).
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

import type { KeyboardScreenProps } from "./KeyboardScreen.types";

export default function KeyboardScreen({ rest, style, children }: KeyboardScreenProps) {
  const keyboard = useAnimatedKeyboard();
  const room = useAnimatedStyle(() => ({ height: Math.max(rest, keyboard.height.get()) }));
  return (
    <View style={[{ flex: 1 }, style]}>
      {children}
      <Animated.View style={room} />
    </View>
  );
}
