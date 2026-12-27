// The pages' building blocks on black (INK): a card, a section's heading,
// a field's label, a tappable row with an icon, the page's big action card,
// and a tile.
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";

type Icon = keyof typeof MaterialIcons.glyphMap;

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.section} accessibilityRole="header">
      {children}
    </Text>
  );
}

// Over one control or a question: smaller than a section's heading.
export function FieldLabel({ children }: { children: string }) {
  const styles = useStyles();
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

// `tint`: the icon's colour where it says something (a result, a place on
// the ranking) or, the app's blue, where the row is the page's way on;
// white otherwise, as a long list in colour would be a lot of it.
// `titleTint`: the title's, for the pilot's own place.
export function Row({
  icon,
  tint,
  title,
  titleTint,
  detail,
  value,
  onPress,
  first,
  destructive,
}: {
  icon: Icon;
  tint?: string;
  title: string;
  titleTint?: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  first?: boolean; // no separator above
  destructive?: boolean;
}) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.row, !first && styles.separator, pressed && styles.pressed]}
    >
      <IconWell icon={icon} tint={destructive ? HOME.red : tint} />
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: destructive ? HOME.red : titleTint ?? HOME.text }]}>{title}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {onPress && !destructive ? <MaterialIcons name="chevron-right" size={24} color={HOME.text3} /> : null}
    </Pressable>
  );
}

// An icon on a round dark well, as the round buttons.
function IconWell({ icon, tint }: { icon: Icon; tint?: string }) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <View style={styles.icon}>
      <MaterialIcons name={icon} size={20} color={tint ?? HOME.text} />
    </View>
  );
}

// The page's main action: a tall white card, black on it, its icon in the
// app's blue.
export function ActionCard({ icon, title, detail, onPress }: { icon: Icon; title: string; detail: string; onPress: () => void }) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: HOME.accentPressed }]}
    >
      <MaterialIcons name={icon} size={32} color={HOME.skyOnButton} />
      <View style={styles.actionText}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionDetail}>{detail}</Text>
      </View>
      <MaterialIcons name="arrow-forward" size={24} color={HOME.onAccent} />
    </Pressable>
  );
}

// Half the page's width: one thing to do, with its icon, name and a line
// about it, its icon in the app's blue (Home's Train and Your record). Two
// go in a `Tiles` row, four on an iPad. It gives a little under the finger.
export function Tile({ icon, title, detail, onPress }: { icon: Icon; title: string; detail: string; onPress: () => void }) {
  const { HOME } = useLook();
  const styles = useStyles();
  const [pressed, setPressed] = useState(false);
  const still = useReducedMotion();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={styles.tilePlace}
    >
      <Animated.View style={[styles.tile, GIVE, pressed && styles.pressed, { transform: [{ scale: pressed && !still ? 0.97 : 1 }] }]}>
        <View style={styles.tileTop}>
          <IconWell icon={icon} tint={HOME.sky} />
          <MaterialIcons name="chevron-right" size={24} color={HOME.text3} />
        </View>
        <Text style={styles.tileTitle}>{title}</Text>
        <Text style={styles.tileDetail}>{detail}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function Tiles({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return <View style={styles.tiles}>{children}</View>;
}

// A tile giving under the finger: Reanimated's, so not in the StyleSheet,
// whose types take no transition.
const GIVE = { transitionProperty: "transform", transitionDuration: 120, transitionTimingFunction: "ease-out" } as const;

const useStyles = lookStyles(({ HOME, HOME_SHEET, INK }) => StyleSheet.create({
  card: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
  },
  section: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    marginTop: SPACING.lg,
  },
  fieldLabel: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginTop: SPACING.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 64,
    paddingLeft: SPACING.lg,
    paddingRight: SPACING.md,
    paddingVertical: SPACING.md,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  pressed: {
    backgroundColor: HOME.cardPressed,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.raised,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "500",
  },
  rowDetail: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  value: {
    color: HOME.text2,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
    paddingHorizontal: 20,
    paddingVertical: SPACING.lg,
    minHeight: 96,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.accent,
  },
  actionText: {
    flex: 1,
    gap: 3,
  },
  actionTitle: {
    color: HOME.onAccent,
    fontSize: 19,
    fontWeight: "600",
  },
  actionDetail: {
    color: INK.onButton2,
    fontSize: 15,
    lineHeight: 20,
  },
  tiles: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  tilePlace: {
    flex: 1,
  },
  tile: {
    flexGrow: 1,
    padding: SPACING.lg,
    gap: 3,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME_SHEET.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME_SHEET.cardEdge,
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  tileTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  tileDetail: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
}));
