// The reply bar's + on the web and Android: its short list opens over it
// (iOS has the system's menu, MoreMenu.ios.tsx).
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { IconSymbol } from "@/components/ui/IconSymbol";

import type { MoreMenuProps } from "./MoreMenu.types";

export default function MoreMenu({ items, size, open, onOpen }: MoreMenuProps) {
  const { INK } = useLook();
  const styles = useStyles();
  return (
    <View>
      {open ? (
        <View style={[styles.menu, { bottom: size + SPACING.lg }]} accessibilityRole="menu">
          {items.map((i) => (
            <Pressable
              key={i.label}
              onPress={() => {
                onOpen(false);
                i.onPress();
              }}
              disabled={i.disabled}
              accessibilityRole="menuitem"
              accessibilityState={{ disabled: !!i.disabled }}
              style={({ pressed }) => [styles.item, pressed && styles.pressed, i.disabled && styles.off]}>
              <IconSymbol name={i.icon} size={20} color={INK.text} />
              <Text style={styles.itemText}>{i.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Pressable
        onPress={() => onOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={open ? "Close the menu" : "More"}
        accessibilityState={{ expanded: open }}
        hitSlop={6}
        style={({ pressed }) => [styles.button, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.pressed]}>
        <IconSymbol name={open ? "xmark" : "plus"} size={24} color={INK.text} weight="regular" />
      </Pressable>
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    backgroundColor: INK.raised,
  },
  menu: {
    position: "absolute",
    left: -SPACING.sm,
    minWidth: 240,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK.glassEdge,
    backgroundColor: INK.card,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 44,
    paddingHorizontal: SPACING.lg,
  },
  off: {
    opacity: 0.35,
  },
  itemText: {
    color: INK.text,
    fontSize: 17,
  },
}));
