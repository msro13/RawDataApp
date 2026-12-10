import type React from "react";
import type { StyleProp, ViewStyle } from "react-native";

export type KeyboardScreenProps = {
  // The room under the content with the keyboard down (the safe area's
  // bottom inset).
  rest: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};
