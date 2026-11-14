// A capsule in the game's top bar (BarCapsule.tsx, BarCapsule.ios.tsx).
import type React from "react";
import type { StyleProp, ViewStyle } from "react-native";

export type BarCapsuleProps = {
  height: number;
  style?: StyleProp<ViewStyle>; // its content's layout: padding, gap
  children: React.ReactNode;
};
