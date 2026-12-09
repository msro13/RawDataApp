// Home's sheet as glass with a colour gradient over it (9 Dec 2026, the
// user, on a screenshot of Home: "a color gradient and liquid glassy"; the
// subtle gradient, HOME_SHEET): Liquid Glass where iOS has it (26 and
// later), a dark material blur before (an iPad on iPadOS 16) and on the
// web, a solid gradient with Reduce Transparency on. It fills the sheet's
// background shape (DetentSheet), which clips it to its corners and draws
// the rim.
import React from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { GlassView } from "expo-glass-effect";

import { HOME_SHEET } from "@/components/flightgame/theme";
import { liquidGlass, useReduceTransparency } from "@/components/ios/Glass";

const gradient = (g: string) => ({ [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: g }) as ViewStyle;

export default function SheetGlass() {
  const solid = useReduceTransparency();
  if (solid) return <View style={[StyleSheet.absoluteFill, gradient(HOME_SHEET.solid)]} />;
  return (
    <>
      {liquidGlass ? (
        <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme="dark" />
      ) : (
        <BlurView style={StyleSheet.absoluteFill} intensity={90} tint="systemThinMaterialDark" />
      )}
      <View style={[StyleSheet.absoluteFill, gradient(HOME_SHEET.tint)]} />
    </>
  );
}
