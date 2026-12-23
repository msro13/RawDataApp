// The report's round glass buttons (CloseButton.tsx, CloseButton.ios.tsx):
// its way out, and since 23 Dec 2026 its share button opposite.
import type { StyleProp, ViewStyle } from "react-native";

export const CLOSE_SIZE = 36; // diameter, unless given

export type CloseButtonProps = {
  onPress: () => void;
  icon?: "close" | "share"; // default the cross
  size?: number;
  label?: string; // for VoiceOver (default "Exit")
  style?: StyleProp<ViewStyle>; // its place on the card
};
