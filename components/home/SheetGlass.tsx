// Home's sheet as glass, dark or light as the device, the background's blooms showing through it
// (HOME_SHEET; 23 Dec 2026, the user; black over a picture from 11 Dec):
// Liquid Glass where iOS has it (26 and later), a dark material
// blur before (an iPad on iPadOS 16) and on the web, a solid page with
// Reduce Transparency on. It fills the sheet's background shape
// (DetentSheet), which clips it to its corners and draws the rim.
import React from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { GlassView } from "expo-glass-effect";

import { HOME } from "@/components/flightgame/theme";
import { useColorScheme, useLook } from "@/components/ui/scheme";
import { liquidGlass, useReduceTransparency } from "@/components/ios/Glass";
import { gradient } from "@/components/ui/gradient";

// The web's backdrop filter ignores its parent's clip.
const webCorners: ViewStyle | null = Platform.OS === "web" ? { borderRadius: HOME.sheetRadius } : null;

export default function SheetGlass() {
  const { HOME_SHEET } = useLook();
  const scheme = useColorScheme();
  const solid = useReduceTransparency();
  if (solid) return <View style={[StyleSheet.absoluteFill, { backgroundColor: HOME_SHEET.solid }]} />;
  return (
    <>
      {liquidGlass ? (
        <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme={scheme} />
      ) : (
        <BlurView style={[StyleSheet.absoluteFill, webCorners]} intensity={90} tint={scheme === "dark" ? "systemThinMaterialDark" : "systemMaterialLight"} />
      )}
      <View style={[StyleSheet.absoluteFill, gradient(HOME_SHEET.tint)]} />
    </>
  );
}
