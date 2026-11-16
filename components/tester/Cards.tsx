// The dashboard's building blocks on the dark sheet: a card, a section
// label, a tappable row with an icon, a big action card, and tiles two
// abreast.
import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { alpha, HOME, SPACING } from "@/components/flightgame/theme";

type Icon = keyof typeof MaterialIcons.glyphMap;

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.section}>{children.toUpperCase()}</Text>;
}

export function Row({
  icon,
  tint = HOME.accent,
  title,
  detail,
  value,
  onPress,
  first,
  destructive,
  soft,
}: {
  icon: Icon;
  tint?: string;
  // The icon in its colour on a faint wash of it, as on a tile: for the
  // bright tints, where a white icon is 2.0:1 (`tint` then a #rrggbb).
  soft?: boolean;
  title: string;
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
      <View style={[styles.icon, { backgroundColor: destructive ? HOME.red : soft ? alpha(tint, 0.2) : tint }]}>
        <MaterialIcons name={icon} size={19} color={soft && !destructive ? tint : HOME.text} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, destructive && { color: HOME.red }]}>{title}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {onPress && !destructive ? <MaterialIcons name="chevron-right" size={22} color={HOME.text3} /> : null}
    </Pressable>
  );
}

// The page's main action: a tall accent card.
export function ActionCard({ icon, title, detail, onPress }: { icon: Icon; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: HOME.accentPressed }]}
    >
      <MaterialIcons name={icon} size={34} color={HOME.onAccent} />
      <View style={styles.actionText}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionDetail}>{detail}</Text>
      </View>
      <MaterialIcons name="arrow-forward" size={24} color={HOME.onAccent} />
    </Pressable>
  );
}

// Tiles two abreast: the page's other ways in, each with its own colour.
export function TileRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.tiles}>{children}</View>;
}

// A way in on a tile: its icon in its colour, its name, what it is, and a
// line of the tester's own (a best score, a count). The icon is drawn in
// the colour on a faint wash of it: white on the orange and the green was
// 2.0:1 (the design critique, 14 Nov 2026); `tint` is a #rrggbb.
export function Tile({
  icon,
  tint = HOME.accent,
  title,
  detail,
  foot,
  onPress,
}: {
  icon: Icon;
  tint?: string;
  title: string;
  detail: string;
  foot?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={foot ? `${title}. ${detail}. ${foot}` : `${title}. ${detail}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.tileHead}>
        <View style={[styles.tileIcon, { backgroundColor: alpha(tint, 0.2) }]}>
          <MaterialIcons name={icon} size={22} color={tint} />
        </View>
        <MaterialIcons name="chevron-right" size={22} color={HOME.text3} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileDetail}>{detail}</Text>
      {foot ? <Text style={[styles.tileFoot, { color: tint }]}>{foot}</Text> : null}
    </Pressable>
  );
}

// A number with its caption, for a row of stats.
export function Stat({ value, caption }: { value: string; caption: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statCaption}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
  },
  section: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.6,
    marginTop: SPACING.md,
    marginLeft: SPACING.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 56,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  pressed: {
    backgroundColor: HOME.cardPressed,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: HOME.text,
    fontSize: 17,
  },
  rowDetail: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 17,
  },
  value: {
    color: HOME.text2,
    fontSize: 17,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
    padding: 20,
    minHeight: 96,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.accent,
  },
  actionText: {
    flex: 1,
    gap: 3,
  },
  actionTitle: {
    color: HOME.onAccent,
    fontSize: 20,
    fontWeight: "700",
  },
  actionDetail: {
    color: "rgba(255, 255, 255, 0.85)",
    fontSize: 14,
    lineHeight: 19,
  },
  tiles: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  tile: {
    flex: 1,
    gap: 3,
    padding: SPACING.lg,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  tileHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  tileTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  tileDetail: {
    flexGrow: 1,
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 17,
  },
  tileFoot: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: SPACING.sm,
    fontVariant: ["tabular-nums"],
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.lg,
    gap: 2,
  },
  statValue: {
    color: HOME.text,
    fontSize: 28,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  statCaption: {
    color: HOME.text2,
    fontSize: 13,
  },
});
