// The iOS screens' surfaces (*.ios.tsx). On the app's black pages, solid
// dark ones (INK; 11 Dec 2026): InkPanel and InkButton, with the palette of
// those pages (usePalette). Over a picture (the game's windshield, the tab
// bar), Liquid Glass panels and buttons (iOS 26 and later; a material blur
// before): Glass and GlassButton. After
// Expo's guidance for expo-glass-effect: glass only where both the system
// and the API have it; a solid surface with Reduce Transparency on; the
// glass shapes itself by its radius and is never clipped from outside
// (that cuts its rim highlight and its press bulge), so content that must
// stay inside the rounded shape is clipped in a view inside it (`clip`);
// only controls are interactive glass.
import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  View,
  type ColorValue,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useColorScheme } from "@/components/ui/scheme";
import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import { alpha, HOME, INK, ROLE_TINT } from "@/components/flightgame/theme";

// Both checks: some iOS 26 betas have the look without the API, and crash.
const LIQUID = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
// iOS 26 and later: Liquid Glass, and the system's scroll edge effect under headers.
export const liquidGlass = LIQUID;

const LIGHT = {
  dark: false,
  text: "#000000",
  secondary: "rgba(60, 60, 67, 0.62)",
  separator: "rgba(60, 60, 67, 0.2)",
  fill: "rgba(120, 120, 128, 0.12)",
  blue: "#007AFF",
  sky: "#007AFF",
  orange: "#FF9500",
  green: "#34C759",
  red: "#FF3B30",
  yellow: "#B25000",
  yellowFill: "rgba(255, 204, 0, 0.22)",
  value: "#007AFF", // an action's response
  left: "#007AFF", // who does it: CM1 or PF, CM2 or PM, both
  right: "#FF9500",
  both: "#34C759",
  backdrop:
    "radial-gradient(circle at 12% 0%, rgba(0, 122, 255, 0.28) 0%, rgba(0, 122, 255, 0) 55%), " +
    "radial-gradient(circle at 100% 38%, rgba(255, 149, 0, 0.16) 0%, rgba(255, 149, 0, 0) 45%), " +
    "linear-gradient(180deg, #e6f0fb 0%, #f2f2f7 50%, #eceef3 100%)",
};
const DARK: typeof LIGHT = {
  dark: true,
  // The app's black and white (theme.ts, HOME).
  text: HOME.text,
  secondary: HOME.text2,
  separator: HOME.edge,
  fill: HOME.field,
  blue: HOME.accent,
  sky: HOME.sky, // here, or the way on
  orange: HOME.orange,
  green: HOME.green,
  red: HOME.red,
  yellow: HOME.orange,
  yellowFill: alpha(HOME.orange, 0.14),
  value: HOME.text2,
  ...ROLE_TINT,
  backdrop: "",
};
export type Palette = typeof LIGHT;

export function usePalette(): Palette {
  return useColorScheme() === "dark" ? DARK : LIGHT;
}

// The backdrop as a style, for a screen's root view or scroll view.
export function backdrop(p: Palette): ViewStyle {
  return p.dark ? { backgroundColor: HOME.backdrop } : { backgroundColor: "#f2f2f7", experimental_backgroundImage: p.backdrop };
}

// Whether the user has Reduce Transparency on (Settings, Accessibility).
export function useReduceTransparency(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    // The web has neither (the flashcards use the glass there too).
    if (typeof AccessibilityInfo.isReduceTransparencyEnabled !== "function") return;
    let live = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((on) => live && setReduce(on))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

type GlassProps = {
  style?: StyleProp<ViewStyle>;
  tint?: ColorValue; // tinted glass (a filled shape before iOS 26)
  interactive?: boolean; // the glass reacts to touch: controls only
  clear?: boolean; // the more transparent variant
  scheme?: "light" | "dark"; // force the glass's appearance (default: the system's)
  radius?: number;
  // Keep the content inside the rounded shape (rows with a highlight, a
  // list running to the edge): clipped in a view inside the glass, which
  // takes the style's padding.
  clip?: boolean;
  children?: React.ReactNode;
};

// The style's padding, for the clipping view inside the glass.
function splitPadding(style: StyleProp<ViewStyle>): { outer: ViewStyle; padding: ViewStyle } {
  const outer: Record<string, unknown> = {};
  const padding: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(StyleSheet.flatten(style) ?? {})) (k.startsWith("padding") ? padding : outer)[k] = v;
  return { outer: outer as ViewStyle, padding: padding as ViewStyle };
}

export function Glass({ style, tint, interactive, clear, scheme, radius = 22, clip, children }: GlassProps) {
  const p = usePalette();
  const solid = useReduceTransparency();
  const dark = scheme ? scheme === "dark" : p.dark;
  const shape: ViewStyle = { borderRadius: radius, borderCurve: "continuous" };
  let outer = style;
  let content = children;
  if (clip) {
    const split = splitPadding(style);
    outer = split.outer;
    content = <View style={[shape, styles.clip, split.padding]}>{children}</View>;
  }
  // Reduce Transparency: neither glass nor blur, a solid surface.
  if (solid) {
    return <View style={[shape, { backgroundColor: tint ?? (dark ? HOME.card : "#ffffff") }, outer]}>{content}</View>;
  }
  if (LIQUID) {
    return (
      <GlassView
        style={[shape, outer]}
        glassEffectStyle={clear ? "clear" : "regular"}
        tintColor={tint}
        isInteractive={interactive}
        colorScheme={scheme ?? "auto"}
      >
        {content}
      </GlassView>
    );
  }
  // Before iOS 26: tinted glass becomes a filled shape, the rest a blur
  // (which, unlike glass, needs the clip for its rounded corners).
  if (tint) {
    return <View style={[shape, { backgroundColor: tint }, outer]}>{content}</View>;
  }
  return (
    <BlurView
      intensity={70}
      tint={dark ? "systemThinMaterialDark" : "systemThinMaterialLight"}
      style={[shape, styles.blur, outer]}
    >
      {content}
    </BlurView>
  );
}

// A solid card on the app's black pages. `tint`: another fill (a chosen
// one's white, a result's). `clip`: its content kept inside its corners.
export function InkPanel({ style, tint, radius = INK.cardRadius, clip, children }: InkPanelProps) {
  return (
    <View style={[{ borderRadius: radius, borderCurve: "continuous", backgroundColor: tint ?? HOME.card }, clip && styles.clip, style]}>
      {children}
    </View>
  );
}
type InkPanelProps = Pick<GlassProps, "style" | "tint" | "radius" | "clip" | "children">;

type ButtonProps = GlassProps & {
  onPress: () => void;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>; // layout of the button in its parent
  accessibilityLabel?: string;
  hitSlop?: number;
};

// Pointer hover (iPad trackpad, mouse or Pencil): whether the pointer is
// over the view, with the handlers to spread on it.
export function useHover() {
  const [hovered, setHovered] = useState(false);
  return [hovered, { onPointerEnter: () => setHovered(true), onPointerLeave: () => setHovered(false) }] as const;
}

type PressProps = Pick<ButtonProps, "onPress" | "disabled" | "containerStyle" | "accessibilityLabel" | "hitSlop">;

export function GlassButton({ onPress, disabled, containerStyle, accessibilityLabel, hitSlop, ...glass }: ButtonProps) {
  // Liquid Glass answers the touch itself; the blur gets a press scale.
  return (
    <PressSurface {...{ onPress, disabled, containerStyle, accessibilityLabel, hitSlop }} pressStyle={LIQUID ? undefined : styles.pressScale}>
      <Glass interactive {...glass} />
    </PressSurface>
  );
}

// A solid dark button on a black page or a card (a round one, a small pill);
// `tint` fills it: white for the main one, black on it.
export function InkButton({ onPress, disabled, containerStyle, accessibilityLabel, hitSlop, tint, ...panel }: PressProps & Omit<InkPanelProps, "clip">) {
  return (
    <PressSurface {...{ onPress, disabled, containerStyle, accessibilityLabel, hitSlop }} pressStyle={styles.pressDim}>
      <InkPanel tint={tint ?? HOME.field} {...panel} />
    </PressSurface>
  );
}

function PressSurface({
  onPress,
  disabled,
  containerStyle,
  accessibilityLabel,
  hitSlop,
  pressStyle,
  children,
}: PressProps & { pressStyle?: ViewStyle; children: React.ReactNode }) {
  // Under the pointer the button lifts, as iPadOS buttons do.
  const [hovered, hover] = useHover();
  const [lift] = useState(() => new Animated.Value(1));
  useEffect(() => {
    Animated.spring(lift, { toValue: hovered && !disabled ? 1.05 : 1, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  }, [hovered, disabled, lift]);
  return (
    <Animated.View style={[containerStyle, { transform: [{ scale: lift }] }]}>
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
        {...hover}
        style={({ pressed }) => [disabled && styles.disabled, pressed && pressStyle]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

// A pressable row that also knows when the pointer is over it.
type RowProps = Omit<PressableProps, "style"> & {
  style: (state: { pressed: boolean; hovered: boolean }) => StyleProp<ViewStyle>;
};

export function HoverPressable({ style, ...rest }: RowProps) {
  const [hovered, hover] = useHover();
  return <Pressable {...rest} {...hover} style={({ pressed }) => style({ pressed, hovered })} />;
}

const styles = StyleSheet.create({
  clip: {
    overflow: "hidden",
  },
  blur: {
    overflow: "hidden",
  },
  disabled: {
    opacity: 0.4,
  },
  pressDim: {
    opacity: 0.7,
  },
  pressScale: {
    transform: [{ scale: 0.97 }],
  },
});
