// The report card's way out (CloseButton.tsx, CloseButton.ios.tsx).
import type { StyleProp, ViewStyle } from "react-native";

export const CLOSE_SIZE = 36; // diameter

export type CloseButtonProps = {
  onPress: () => void;
  label?: string; // for VoiceOver (default "Exit")
  style?: StyleProp<ViewStyle>; // its place on the card
};
