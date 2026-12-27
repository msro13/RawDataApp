// The app's buttons on iOS: SwiftUI's (components/ios/NativeButton.tsx), the
// same props and sizes as Buttons.tsx.
import React from "react";
import { StyleSheet } from "react-native";

import { INK, SPACING } from "@/components/flightgame/theme";
import { useLook } from "@/components/ui/scheme";
import { NativeButton } from "@/components/ios/NativeButton";
import { Segmented } from "@/components/tester/Segmented";

import { SYMBOL, type ChipProps, type ChipsProps, type PillButtonProps, type RoundButtonProps, type TextLinkProps } from "./Buttons.types";

export function PillButton({ title, onPress, disabled, dark, small, glass, icon, busy, text, style, accessibilityLabel }: PillButtonProps) {
  const { INK } = useLook();
  return (
    <NativeButton
      title={title}
      symbol={icon && SYMBOL[icon]}
      look={glass ? "glass" : dark ? "bordered" : "prominent"}
      color={glass || dark ? INK.text : INK.onButton}
      text={text ?? (small ? "body" : "title3")}
      busy={busy}
      disabled={disabled}
      label={accessibilityLabel}
      slop={glass ? { x: 4, y: 7 } : undefined}
      onPress={onPress}
      style={[styles.pill, small && styles.pillSmall, style]}
    />
  );
}

export function RoundButton({ icon, label, onPress, size = 46, disabled, bare, fill, tint, iconSize = size * 0.4, busy, style }: RoundButtonProps) {
  return (
    <NativeButton
      symbol={SYMBOL[icon]}
      symbolSize={iconSize}
      look={bare ? "borderless" : fill ? "prominent" : "bordered"}
      fill={fill}
      color={tint}
      round
      busy={busy}
      disabled={disabled}
      label={label}
      onPress={onPress}
      style={[{ width: size, height: size }, style]}
    />
  );
}

export function TextLink({ title, onPress, tint, disabled, icon, strong, text = "body", style, accessibilityLabel }: TextLinkProps) {
  const { INK } = useLook();
  return (
    <NativeButton
      title={title}
      trailing={icon && SYMBOL[icon]}
      look="borderless"
      color={tint ?? INK.text2}
      text={text}
      weight={strong ? "semibold" : "regular"}
      wrap
      disabled={disabled}
      label={accessibilityLabel}
      onPress={onPress}
      style={[styles.link, style]}
    />
  );
}

export function Chip({ title, on, onPress, many }: ChipProps) {
  const { INK } = useLook();
  return (
    <NativeButton
      title={title}
      symbol={many && on ? SYMBOL.check : undefined}
      symbolSize={13}
      look={on ? "prominent" : "bordered"}
      color={on ? INK.onButton : INK.text}
      text="callout"
      weight={on ? "semibold" : "medium"}
      selected={on}
      haptic
      onPress={onPress}
      style={styles.chip}
    />
  );
}

export function Chips<T extends string>(props: ChipsProps<T>) {
  return <Segmented {...props} />;
}

const styles = StyleSheet.create({
  pill: {
    height: INK.pillHeight,
    paddingHorizontal: SPACING.lg,
  },
  pillSmall: {
    height: INK.pillHeightSmall,
  },
  link: {
    minHeight: 44,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACING.lg,
  },
});
