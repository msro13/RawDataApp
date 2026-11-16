// The dashboard's round buttons on iOS: Liquid Glass circles with SF
// Symbols (a solid circle with Reduce Transparency; components/ios/Glass).
import React from "react";
import { StyleSheet, Text } from "react-native";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { HOME } from "@/components/flightgame/theme";
import { GlassButton } from "@/components/ios/Glass";

import type { CircleButtonProps } from "./CircleButton.types";

const SYMBOL: Record<NonNullable<CircleButtonProps["icon"]>, SFSymbol> = {
  share: "square.and.arrow.up",
  settings: "gearshape",
  plus: "plus",
  person: "person.fill",
};

export default function CircleButton({ icon, initials, label, onPress, size = 52 }: CircleButtonProps) {
  return (
    <GlassButton
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      scheme="dark"
      radius={size / 2}
      tint={initials ? "rgba(142, 142, 147, 0.55)" : undefined}
      style={[styles.button, { width: size, height: size }]}
    >
      {initials ? (
        <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials}</Text>
      ) : icon ? (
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
  initials: {
    color: HOME.text,
    fontWeight: "700",
  },
});
