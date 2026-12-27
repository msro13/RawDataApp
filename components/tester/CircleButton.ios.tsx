// The dashboard's round buttons on iOS: SwiftUI's, with SF Symbols. The
// avatar is white with black initials, the pilot's own colour (as their
// bubbles in the interview). With the pilot's photo (tester/photo.ts), the
// photo is under a clear button instead.
import React from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import type { SFSymbol } from "expo-symbols";

import { useLook } from "@/components/ui/scheme";
import { NativeButton } from "@/components/ios/NativeButton";

import type { CircleButtonProps } from "./CircleButton.types";

const SYMBOL: Record<NonNullable<CircleButtonProps["icon"]>, SFSymbol> = {
  share: "square.and.arrow.up",
  settings: "gearshape",
  plus: "plus",
};

export default function CircleButton({ icon, initials, photo, label, onPress, size = 46 }: CircleButtonProps) {
  const { HOME } = useLook();
  const circle = { width: size, height: size };
  if (initials && photo) {
    return (
      <View style={[circle, styles.photo, { borderRadius: size / 2 }]}>
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
        <NativeButton look="borderless" round label={label} haptic onPress={onPress} style={StyleSheet.absoluteFill} />
      </View>
    );
  }
  if (initials) {
    return <NativeButton look="prominent" fill={HOME.accent} color={HOME.onAccent} round title={initials} weight="bold" label={label} haptic onPress={onPress} style={circle} />;
  }
  return <NativeButton round symbol={icon && SYMBOL[icon]} symbolSize={size * 0.4} color={HOME.sky} weight="medium" label={label} haptic onPress={onPress} style={circle} />;
}

const styles = StyleSheet.create({
  photo: {
    overflow: "hidden",
  },
});
