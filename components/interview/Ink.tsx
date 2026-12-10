// The interview's pieces in its black-and-white look (INK in theme.ts, the
// user's reference screenshots of 10 Dec 2026): the screen on pure black
// with a round dark button at its top left, the big white pill, a grey
// link under it, the footer over a hairline, option chips, and the glass
// labels laid over a picture.
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { INK, SPACING } from "@/components/flightgame/theme";
import { useHydrated } from "@/components/ui/useHydrated";

type Icon = keyof typeof MaterialIcons.glyphMap;

// A modal screen on black: its bar (a round button on the left, anything
// in the middle), then the content. The content has icons, so it waits
// for useHydrated on the web.
export function InkScreen({ left, center, children }: { left?: React.ReactNode; center?: React.ReactNode; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated();
  // An iOS modal sheet starts below the status bar; elsewhere a modal is
  // the whole screen (as components/tester/Sheet.tsx).
  const top = Platform.OS === "ios" ? SPACING.sm : insets.top + SPACING.sm;
  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <View style={styles.bar}>
        <View style={styles.barSide}>{hydrated ? left : null}</View>
        <View style={styles.barCenter}>{hydrated ? center : null}</View>
        <View style={styles.barSide} />
      </View>
      {hydrated ? children : <View style={styles.flex} />}
    </View>
  );
}

export function RoundButton({ icon, label, onPress, size = 46 }: { icon: Icon; label: string; onPress: () => void; size?: number }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.round, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.roundPressed]}>
      <MaterialIcons name={icon} size={size * 0.62} color={INK.text} />
    </Pressable>
  );
}

// The page's one action: white, full width, black text.
export function PillButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.pill, pressed && styles.pillPressed, disabled && styles.pillOff]}>
      <Text style={styles.pillText}>{title}</Text>
    </Pressable>
  );
}

export function TextLink({ title, onPress, tint = INK.text2 }: { title: string; onPress: () => void; tint?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={styles.link}>
      <Text style={[styles.linkText, { color: tint }]}>{title}</Text>
    </Pressable>
  );
}

// The foot of the screen over a hairline: the pill, and a link under it.
export function Footer({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, SPACING.lg) }]}>{children}</View>;
}

// One choice of a few: the chosen chip white with black text.
export function Chips<T extends string>({
  value,
  options,
  labelOf,
  onChange,
  label,
}: {
  value: T;
  options: readonly T[];
  labelOf: (o: T) => string;
  onChange: (o: T) => void;
  label: string;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={({ pressed }) => [styles.chip, on ? styles.chipOn : pressed && styles.chipPressed]}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{labelOf(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A label of frosted glass over a picture.
export function GlassLabel({ icon, text, style }: { icon: Icon; text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.glass, style]}>
      <BlurView style={[StyleSheet.absoluteFill, styles.glassBlur]} intensity={40} tint="dark" />
      <MaterialIcons name={icon} size={20} color={INK.text} />
      <Text style={styles.glassText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: INK.bg,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    paddingHorizontal: SPACING.lg,
  },
  barSide: {
    width: 52,
  },
  barCenter: {
    flex: 1,
    alignItems: "center",
  },
  round: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.raised,
  },
  roundPressed: {
    backgroundColor: INK.card,
  },
  pill: {
    height: INK.pillHeight,
    borderRadius: INK.pillHeight / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.button,
  },
  pillPressed: {
    backgroundColor: INK.buttonPressed,
  },
  pillOff: {
    opacity: 0.35,
  },
  pillText: {
    color: INK.onButton,
    fontSize: 19,
    fontWeight: "600",
  },
  link: {
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  linkText: {
    fontSize: 17,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    gap: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: INK.edge,
    backgroundColor: INK.bg,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACING.lg,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.raised,
  },
  chipPressed: {
    backgroundColor: INK.cardPressed,
  },
  chipOn: {
    backgroundColor: INK.button,
  },
  chipText: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "500",
  },
  chipTextOn: {
    color: INK.onButton,
    fontWeight: "600",
  },
  glass: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    alignSelf: "flex-start",
    paddingHorizontal: SPACING.lg,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: INK.glass,
    borderWidth: 1,
    borderColor: INK.glassEdge,
  },
  glassBlur: {
    borderRadius: 22, // the web's backdrop filter ignores its parent's clip
  },
  glassText: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "600",
  },
});
