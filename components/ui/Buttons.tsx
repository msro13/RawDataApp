// The app's buttons on the web and Android: the blue pill of a page's main
// action (29 Dec 2026, as Apple's own; white with black words before), grey
// for a second choice beside it, small on a card over the cockpit, the round
// grey button, the link under a pill, and the option chip. iOS has SwiftUI's
// (Buttons.ios.tsx), same props.
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING, UI } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";

import { TEXT, type ChipProps, type ChipsProps, type PillButtonProps, type RoundButtonProps, type TextLinkProps } from "./Buttons.types";

// The page's one action: blue, full width, white words (`fill` and `tint`
// for a page with a colour of its own). `dark`: a second choice beside or
// under it, on grey; `small`: on a card over the cockpit, or
// inside a page's card; `glass`: on the windshield.
export function PillButton({ title, onPress, disabled, dark, small, glass, fill, tint, icon, busy, text, style, accessibilityLabel }: PillButtonProps) {
  const { INK } = useLook();
  const styles = useStyles();
  const color = tint ?? (dark || glass ? INK.text : INK.onProminent);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled, busy }}
      hitSlop={glass ? 8 : undefined}
      style={({ pressed }) => [
        styles.pill,
        small && styles.pillSmall,
        dark && styles.pillDark,
        glass && styles.pillGlass,
        fill ? { backgroundColor: fill } : null,
        pressed && (fill ? styles.pressed : glass ? styles.pillGlassPressed : dark ? styles.pillDarkPressed : styles.pillPressed),
        disabled && styles.off,
        style,
      ]}>
      {busy ? <ActivityIndicator size="small" color={color} /> : icon ? <MaterialIcons name={icon} size={20} color={color} /> : null}
      <Text style={[styles.pillText, small && styles.pillTextSmall, { color }, text && { fontSize: TEXT[text] }]} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Text>
    </Pressable>
  );
}

export function RoundButton({ icon, label, onPress, size = 46, disabled, bare, glass, fill, tint: own, iconSize, busy, style }: RoundButtonProps) {
  const { INK } = useLook();
  const tint = own ?? INK.text;
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2 },
        bare ? styles.bare : fill ? { backgroundColor: fill } : glass ? styles.floating : null,
        pressed && (fill || bare ? styles.pressed : styles.roundPressed),
        disabled && styles.off,
        style,
      ]}>
      {busy ? <ActivityIndicator size="small" color={tint} /> : <MaterialIcons name={icon} size={iconSize ?? size * 0.62} color={tint} />}
    </Pressable>
  );
}

export function TextLink({ title, onPress, tint: own, disabled, icon, strong, text = "body", style, accessibilityLabel }: TextLinkProps) {
  const { INK } = useLook();
  const tint = own ?? INK.text2;
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, disabled && styles.off, style]}>
      <Text style={[styles.linkText, { color: tint, fontSize: TEXT[text] }, strong && styles.strong]}>{title}</Text>
      {icon ? <MaterialIcons name={icon} size={TEXT[text] + 5} color={tint} /> : null}
    </Pressable>
  );
}

// A choice switched on and off: on, it is the app's blue.
export function Chip({ title, on, onPress, many }: ChipProps) {
  const { INK } = useLook();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={many ? "checkbox" : "radio"}
      accessibilityState={{ checked: on }}
      style={({ pressed }) => [styles.chip, on ? styles.chipOn : pressed && styles.chipPressed]}>
      {many && on ? <MaterialIcons name="check" size={16} color={INK.onProminent} /> : null}
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{title}</Text>
    </Pressable>
  );
}

// One choice of a few, all in sight (iOS: the system's segments).
export function Chips<T extends string>({ value, options, labelOf, onChange, label }: ChipsProps<T>) {
  const styles = useStyles();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => (
        <Chip key={o} title={labelOf(o)} on={o === value} onPress={() => onChange(o)} />
      ))}
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  pill: {
    height: INK.pillHeight,
    borderRadius: INK.pillHeight / 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: SPACING.lg,
    backgroundColor: INK.prominent,
  },
  pillPressed: {
    backgroundColor: INK.prominentPressed,
  },
  pillSmall: {
    height: INK.pillHeightSmall,
    borderRadius: INK.pillHeightSmall / 2,
  },
  pillDark: {
    backgroundColor: INK.raised,
  },
  pillDarkPressed: {
    backgroundColor: INK.raisedPressed,
  },
  pillGlass: {
    backgroundColor: UI.barGlass,
    borderWidth: 1,
    borderColor: UI.glassEdge,
  },
  pillGlassPressed: {
    backgroundColor: UI.glassPressed,
  },
  pillText: {
    fontSize: 17,
    fontWeight: "600",
  },
  pillTextSmall: {
    fontSize: 16,
  },
  off: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.6,
  },
  round: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.raised,
  },
  roundPressed: {
    backgroundColor: INK.card,
  },
  bare: {
    backgroundColor: "transparent",
  },
  // Lifted off the page that scrolls under it.
  floating: {
    boxShadow: "0 1px 6px rgba(0, 0, 0, 0.16)",
  },
  link: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  linkText: {
    textAlign: "center",
  },
  strong: {
    fontWeight: "600",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minHeight: 40,
    paddingHorizontal: SPACING.lg,
    borderRadius: 20,
    backgroundColor: INK.raised,
  },
  chipPressed: {
    backgroundColor: INK.raisedPressed,
  },
  chipOn: {
    backgroundColor: INK.prominent,
  },
  chipText: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "500",
  },
  chipTextOn: {
    color: INK.onProminent,
    fontWeight: "600",
  },
}));
