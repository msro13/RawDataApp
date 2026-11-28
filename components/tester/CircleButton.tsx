// A round button on the dashboard's sheet: an icon, or the tester's
// initials (the avatar). Translucent off iOS; Liquid Glass on iOS
// (CircleButton.ios.tsx), same props. The avatar is a solid azure circle
// with dark initials on both (28 Nov 2026, the user: a glass circle all but
// vanished on the dark sheet, leaving the letters alone).
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME } from "@/components/flightgame/theme";

import type { CircleButtonProps } from "./CircleButton.types";

export const MATERIAL: Record<CircleButtonProps["icon"] & string, keyof typeof MaterialIcons.glyphMap> = {
  share: "ios-share",
  settings: "settings",
  plus: "add",
};

export default function CircleButton({ icon, initials, label, onPress, size = 52 }: CircleButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        initials ? styles.avatar : null,
        pressed && styles.pressed,
      ]}
    >
      {initials ? (
        <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.38 }]}>
          {initials}
        </Text>
      ) : icon ? (
        <MaterialIcons name={MATERIAL[icon]} size={size * 0.46} color={HOME.text} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.glass,
    borderWidth: 1,
    borderColor: HOME.glassEdge,
  },
  avatar: {
    backgroundColor: HOME.accent,
    borderColor: HOME.accent,
  },
  pressed: {
    opacity: 0.7,
  },
  initials: {
    color: HOME.onAccent,
    fontWeight: "700",
  },
});
