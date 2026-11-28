// The dashboard's round buttons on iOS: Liquid Glass circles with SF
// Symbols (a solid circle with Reduce Transparency; components/ios/Glass).
// The avatar is a solid azure circle with dark initials, as iOS draws an
// account's (28 Nov 2026, the user: its tinted glass all but vanished on
// the dark sheet, leaving the letters alone).
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { HOME } from "@/components/flightgame/theme";
import { GlassButton } from "@/components/ios/Glass";

import type { CircleButtonProps } from "./CircleButton.types";

const SYMBOL: Record<NonNullable<CircleButtonProps["icon"]>, SFSymbol> = {
  share: "square.and.arrow.up",
  settings: "gearshape",
  plus: "plus",
};

export default function CircleButton({ icon, initials, label, onPress, size = 52 }: CircleButtonProps) {
  if (initials) {
    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={6}
        style={({ pressed }) => [styles.button, styles.avatar, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.pressed]}
      >
        <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.38 }]}>
          {initials}
        </Text>
      </Pressable>
    );
  }
  return (
    <GlassButton
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      scheme="dark"
      radius={size / 2}
      style={[styles.button, { width: size, height: size }]}
    >
      {icon ? (
        <SymbolView name={SYMBOL[icon]} size={size * 0.44} tintColor={HOME.text} weight="medium" />
      ) : null}
    </GlassButton>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    backgroundColor: HOME.accent,
  },
  pressed: {
    opacity: 0.75,
  },
  initials: {
    color: HOME.onAccent,
    fontWeight: "700",
  },
});
