// Home's sheet as black glass, the airport showing faintly through at its
// top (HOME_SHEET; 11 Dec 2026, with the app's black and white; a colour
// gradient since 9 Dec 2026, the user: "a color gradient and liquid
// glassy"): Liquid Glass where iOS has it (26 and later), a dark material
// blur before (an iPad on iPadOS 16) and on the web, solid black with
// Reduce Transparency on. It fills the sheet's background shape
// (DetentSheet), which clips it to its corners and draws the rim.
import React from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { GlassView } from "expo-glass-effect";

import { HOME, HOME_SHEET } from "@/components/flightgame/theme";
import { liquidGlass, useReduceTransparency } from "@/components/ios/Glass";

const gradient = (g: string) => ({ [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: g }) as ViewStyle;

// The web's backdrop filter ignores its parent's clip.
const webCorners: ViewStyle | null = Platform.OS === "web" ? { borderRadius: HOME.sheetRadius } : null;

export default function SheetGlass() {
  const solid = useReduceTransparency();
  if (solid) return <View style={[StyleSheet.absoluteFill, { backgroundColor: HOME_SHEET.solid }]} />;
  return (
    <>
      {liquidGlass ? (
        <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme="dark" />
      ) : (
        <BlurView style={[StyleSheet.absoluteFill, webCorners]} intensity={90} tint="systemThinMaterialDark" />
      )}
      <View style={[StyleSheet.absoluteFill, gradient(HOME_SHEET.tint)]} />
    </>
  );
}
