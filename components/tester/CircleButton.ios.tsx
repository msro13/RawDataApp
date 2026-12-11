// The dashboard's round buttons on iOS: solid dark circles (INK) with SF
// Symbols. The avatar is white with black initials, the pilot's own colour
// (as their bubbles in the interview). With the pilot's photo
// (tester/photo.ts), the photo fills it instead of the initials.
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { HOME } from "@/components/flightgame/theme";
import { InkButton } from "@/components/ios/Glass";

import type { CircleButtonProps } from "./CircleButton.types";

const SYMBOL: Record<NonNullable<CircleButtonProps["icon"]>, SFSymbol> = {
  share: "square.and.arrow.up",
  settings: "gearshape",
  plus: "plus",
};

export default function CircleButton({ icon, initials, photo, label, onPress, size = 46 }: CircleButtonProps) {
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
        style={({ pressed }) => [styles.button, styles.avatar, styles.clip, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.pressed]}
      >
        {photo ? (
          <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
        ) : (
          <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.38 }]}>
            {initials}
          </Text>
        )}
      </Pressable>
    );
  }
  return (
    <InkButton
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      radius={size / 2}
      style={[styles.button, { width: size, height: size }]}
    >
      {icon ? (
        <SymbolView name={SYMBOL[icon]} size={size * 0.46} tintColor={HOME.text} weight="medium" />
      ) : null}
    </InkButton>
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
  clip: {
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
});
