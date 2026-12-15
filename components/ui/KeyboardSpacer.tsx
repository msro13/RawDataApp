// Android draws edge to edge (React Native 0.81 and later), so its window
// no longer shrinks for the keyboard and a field low on a page ends up
// under it (15 Dec 2026, the Android check). Put after a page's scrolling
// view, in a column that fills the screen: it takes the keyboard's height,
// so the page above shrinks and its field can be scrolled into view. iOS
// and the web need none (iOS's scroll views adjust their own insets).
import React from "react";
import { Platform } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

function AndroidSpacer() {
  const keyboard = useAnimatedKeyboard();
  const room = useAnimatedStyle(() => ({ height: keyboard.height.get() }));
  return <Animated.View style={room} />;
}

export default function KeyboardSpacer() {
  return Platform.OS === "android" ? <AndroidSpacer /> : null;
}
