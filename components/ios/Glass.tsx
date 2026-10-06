// The iOS look, used only by the iOS screens (*.ios.tsx): Liquid Glass
// panels and buttons (iOS 26 and later; a material blur before), the system
// palette, and a backdrop of soft colour for the glass to refract.
import React from "react";
import {
  Pressable,
  useColorScheme,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { BlurView } from "expo-blur";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";

const LIQUID = isLiquidGlassAvailable();
// iOS 26 and later: Liquid Glass, and the system's scroll edge effect under headers.
export const liquidGlass = LIQUID;

const LIGHT = {
  dark: false,
  text: "#000000",
  secondary: "rgba(60, 60, 67, 0.62)",
  separator: "rgba(60, 60, 67, 0.2)",
  fill: "rgba(120, 120, 128, 0.12)",
  blue: "#007AFF",
  orange: "#FF9500",
  green: "#34C759",
  red: "#FF3B30",
  yellow: "#B25000",
  yellowFill: "rgba(255, 204, 0, 0.22)",
  backdrop:
    "radial-gradient(circle at 12% 0%, rgba(0, 122, 255, 0.28) 0%, rgba(0, 122, 255, 0) 55%), " +
    "radial-gradient(circle at 100% 38%, rgba(255, 149, 0, 0.16) 0%, rgba(255, 149, 0, 0) 45%), " +
    "linear-gradient(180deg, #e6f0fb 0%, #f2f2f7 50%, #eceef3 100%)",
};
const DARK: typeof LIGHT = {
  dark: true,
  text: "#ffffff",
  secondary: "rgba(235, 235, 245, 0.62)",
  separator: "rgba(84, 84, 88, 0.55)",
  fill: "rgba(118, 118, 128, 0.24)",
  blue: "#0A84FF",
  orange: "#FF9F0A",
  green: "#30D158",
  red: "#FF453A",
  yellow: "#FFD60A",
  yellowFill: "rgba(255, 214, 10, 0.16)",
  backdrop:
    "radial-gradient(circle at 12% 0%, rgba(10, 132, 255, 0.34) 0%, rgba(10, 132, 255, 0) 55%), " +
    "radial-gradient(circle at 100% 40%, rgba(255, 159, 10, 0.14) 0%, rgba(255, 159, 10, 0) 45%), " +
    "linear-gradient(180deg, #0b1a2d 0%, #05070b 55%, #000000 100%)",
};
export type Palette = typeof LIGHT;

export function usePalette(): Palette {
  return useColorScheme() === "dark" ? DARK : LIGHT;
}

// The backdrop as a style, for a screen's root view or scroll view.
export function backdrop(p: Palette): ViewStyle {
  return { backgroundColor: p.dark ? "#000" : "#f2f2f7", experimental_backgroundImage: p.backdrop };
}

type GlassProps = {
  style?: StyleProp<ViewStyle>;
  tint?: ColorValue; // a translucent colour for tinted glass
  interactive?: boolean; // the glass reacts to touch
  clear?: boolean; // the more transparent variant
  scheme?: "light" | "dark"; // force the glass's appearance (default: the system's)
  radius?: number;
  children?: React.ReactNode;
};

export function Glass({ style, tint, interactive, clear, scheme, radius = 22, children }: GlassProps) {
  const p = usePalette();
  const dark = scheme ? scheme === "dark" : p.dark;
  const shape: ViewStyle = { borderRadius: radius, borderCurve: "continuous" };
  if (LIQUID) {
    return (
      <GlassView
        style={[shape, style]}
        glassEffectStyle={clear ? "clear" : "regular"}
        tintColor={tint}
        isInteractive={interactive}
        colorScheme={scheme ?? "auto"}
      >
        {children}
      </GlassView>
    );
  }
  return (
    <BlurView
      intensity={70}
      tint={dark ? "systemThinMaterialDark" : "systemThinMaterialLight"}
      style={[shape, { overflow: "hidden" }, tint ? { backgroundColor: tint } : null, style]}
    >
      {children}
    </BlurView>
  );
}

type ButtonProps = GlassProps & {
  onPress: () => void;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>; // layout of the button in its parent
  accessibilityLabel?: string;
  hitSlop?: number;
};

export function GlassButton({ onPress, disabled, containerStyle, accessibilityLabel, hitSlop, ...glass }: ButtonProps) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        containerStyle,
        // Liquid Glass answers the touch itself; the blur gets a press scale.
        { opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed && !LIQUID ? 0.97 : 1 }] },
      ]}
    >
      <Glass interactive {...glass} />
    </Pressable>
  );
}
