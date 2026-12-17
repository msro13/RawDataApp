// The pages' building blocks on black (INK): a card, a section's heading,
// a field's label, a tappable row with an icon, the page's big action card,
// and a tile.
import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, INK, SPACING } from "@/components/flightgame/theme";

type Icon = keyof typeof MaterialIcons.glyphMap;

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Text style={styles.section} accessibilityRole="header">
      {children}
    </Text>
  );
}

// Over one control or a question: smaller than a section's heading.
export function FieldLabel({ children }: { children: string }) {
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

// `tint`: the icon's colour where it says something (a result, a place on
// the ranking) or, the app's blue, where the row is the page's way on;
// white otherwise, as a long list in colour would be a lot of it.
// `titleTint`: the title's, for the pilot's own place.
export function Row({
  icon,
  tint = HOME.text,
  title,
  titleTint = HOME.text,
  titleSuffix,
  titleSuffixTint = HOME.text,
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
  titleSuffix?: string;
  titleSuffixTint?: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  first?: boolean; // no separator above
  destructive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.row, !first && styles.separator, pressed && styles.pressed]}
    >
      <IconWell icon={icon} tint={destructive ? HOME.red : tint} />
      <View style={styles.rowText}>
        <View style={styles.titleLine}>
          <Text style={[styles.rowTitle, { color: destructive ? HOME.red : titleTint }]}>{title}</Text>
          {titleSuffix ? <Text style={[styles.rowSuffix, { color: titleSuffixTint }]}>{titleSuffix}</Text> : null}
        </View>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {onPress && !destructive ? <MaterialIcons name="chevron-right" size={24} color={HOME.text3} /> : null}
    </Pressable>
  );
}

// An icon on a round dark well, as the round buttons.
function IconWell({ icon, tint = HOME.text }: { icon: Icon; tint?: string }) {
  return (
    <View style={styles.icon}>
      <MaterialIcons name={icon} size={20} color={tint} />
    </View>
  );
}

// The page's main action: a tall white card, black on it, its icon in the
// app's blue.
export function ActionCard({ icon, title, detail, onPress }: { icon: Icon; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: HOME.accentPressed }]}
    >
      <MaterialIcons name={icon} size={32} color={HOME.skyOnWhite} />
      <View style={styles.actionText}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionDetail}>{detail}</Text>
      </View>
      <MaterialIcons name="arrow-forward" size={24} color={HOME.onAccent} />
    </Pressable>
  );
}

// Half the page's width: one thing to do, with its icon, name and a line
// about it, its icon in the app's blue (Home's Quiz, Logbook, Tasksharing and Memory items). Two go in
// a `Tiles` row; alone in one, it takes its width.
export function Tile({ icon, title, detail, onPress }: { icon: Icon; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.tileTop}>
        <IconWell icon={icon} tint={HOME.sky} />
        <MaterialIcons name="chevron-right" size={24} color={HOME.text3} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileDetail}>{detail}</Text>
    </Pressable>
  );
}

export function Tiles({ children }: { children: React.ReactNode }) {
  return <View style={styles.tiles}>{children}</View>;
}

const styles = StyleSheet.create({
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
  titleLine: {
    flexDirection: "row",
    alignItems: "center",
  },
  rowTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "500",
  },
  rowSuffix: {
    marginLeft: 5,
    fontSize: 17,
    fontWeight: "800",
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
  tile: {
    flex: 1,
    padding: SPACING.lg,
    gap: 3,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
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
});
