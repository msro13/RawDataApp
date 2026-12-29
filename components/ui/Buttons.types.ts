// The app's buttons (Buttons.tsx, Buttons.ios.tsx): the same props, SwiftUI's
// own on iOS.
import type { MaterialIcons } from "@expo/vector-icons";
import type { SFSymbol } from "expo-symbols";
import type { StyleProp, ViewStyle } from "react-native";

// A button's icon by its Material name (the web, Android), and Apple's symbol.
export const SYMBOL = {
  close: "xmark",
  "chevron-left": "chevron.left",
  "chevron-right": "chevron.right",
  "expand-more": "chevron.down",
  "expand-less": "chevron.up",
  "play-arrow": "play.fill",
  pause: "pause.fill",
  replay: "arrow.counterclockwise",
  stop: "stop.fill",
  "volume-up": "speaker.wave.2.fill",
  "volume-off": "speaker.slash.fill",
  flight: "airplane",
  "view-in-ar": "cube",
  star: "star.fill",
  "star-border": "star",
  check: "checkmark",
  "mic-none": "mic",
  "graphic-eq": "waveform",
  "arrow-upward": "arrow.up",
} as const satisfies Partial<Record<keyof typeof MaterialIcons.glyphMap, SFSymbol>>;
export type ButtonIcon = keyof typeof SYMBOL;

// Apple's text styles, with their sizes at the standard setting.
export const TEXT = { title3: 20, body: 17, callout: 16, subheadline: 15, footnote: 13, caption: 12 } as const;
export type TextSize = keyof typeof TEXT;

export type PillButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  dark?: boolean;
  small?: boolean;
  glass?: boolean; // over the windshield
  fill?: string; // the pill's colour, in place of the app's blue
  tint?: string; // the words', over a fill of its own
  icon?: ButtonIcon; // before the words
  busy?: boolean; // a spinner in the icon's place
  text?: TextSize;
  style?: StyleProp<ViewStyle>; // its place in its parent, and its size
  accessibilityLabel?: string;
};

export type RoundButtonProps = {
  icon: ButtonIcon;
  label: string; // for VoiceOver
  onPress: () => void;
  size?: number;
  disabled?: boolean;
  bare?: boolean; // the icon alone
  glass?: boolean; // over a page that scrolls under it: Liquid Glass on iOS
  fill?: string; // filled with a colour, in place of the dark circle
  tint?: string; // the icon's
  iconSize?: number;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
};

export type TextLinkProps = {
  title: string;
  onPress: () => void;
  tint?: string;
  disabled?: boolean;
  icon?: ButtonIcon; // after the words
  strong?: boolean;
  text?: TextSize;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export type ChipProps = {
  title: string;
  on: boolean;
  onPress: () => void;
  many?: boolean; // several can be on at once
};

export type ChipsProps<T extends string> = {
  value: T;
  options: readonly T[];
  labelOf: (o: T) => string;
  onChange: (o: T) => void;
  label: string;
};
