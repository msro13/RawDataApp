// A round button on the dashboard's sheet: an icon, or the tester's
// initials (the avatar): a dark circle (INK) with a Material icon, an SF
// Symbol on iOS (CircleButton.ios.tsx), same props. The avatar is white
// with black initials, the pilot's own colour (as their bubbles in the
// interview). With the pilot's photo
// (tester/photo.ts), the photo fills it instead of the initials.
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Image } from "expo-image";
import { MaterialIcons } from "@expo/vector-icons";

import { lookStyles, useLook } from "@/components/ui/scheme";

import type { CircleButtonProps } from "./CircleButton.types";

export const MATERIAL: Record<CircleButtonProps["icon"] & string, keyof typeof MaterialIcons.glyphMap> = {
  share: "ios-share",
  settings: "settings",
  plus: "add",
};

export default function CircleButton({ icon, initials, photo, label, onPress, size = 46 }: CircleButtonProps) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        initials ? [styles.avatar, styles.clip] : null,
        pressed && styles.pressed,
      ]}
    >
      {initials ? (
        photo ? (
          <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
        ) : (
          <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.38 }]}>
            {initials}
          </Text>
        )
      ) : icon ? (
        <MaterialIcons name={MATERIAL[icon]} size={size * 0.54} color={HOME.sky} />
      ) : null}
    </Pressable>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.field,
  },
  avatar: {
    backgroundColor: HOME.accent,
  },
  pressed: {
    opacity: 0.7,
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
}));
