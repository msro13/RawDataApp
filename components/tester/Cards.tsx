// The dashboard's building blocks on the dark sheet: a card, a section
// label, a tappable row with an icon, a big action card, and a tile.
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { alpha, HOME, HOME_CARD, SPACING } from "@/components/flightgame/theme";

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
}: {
  icon: Icon;
  tint?: string;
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
      <View style={[styles.icon, { backgroundColor: destructive ? HOME.red : tint }]}>
        <MaterialIcons name={icon} size={19} color={HOME.onAccent} />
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

// A Flighty-style card's look (theme.ts HOME_CARD): its gradient over its
// mean colour (React Native draws the gradient with
// experimental_backgroundImage, the web with background-image).
type CardLook = { color: string; gradient: string; text: string; text2: string; light?: boolean };
export const gradientOf = (look: CardLook) =>
  ({
    backgroundColor: look.color,
    [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: look.gradient,
  }) as ViewStyle;

// Half the page's width: one thing to do, with its icon, name and a line
// about it (Home's Task Sharing, Statistics, Flight phases and Memory items),
// on a card in one of Flighty's looks. Two go in a `Tiles` row.
export function Tile({
  icon,
  look,
  title,
  detail,
  onPress,
}: {
  icon: Icon;
  look: CardLook;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const light = look.light === true;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => [styles.tile, gradientOf(look), pressed && styles.tilePressed]}
    >
      <View style={styles.tileTop}>
        <View style={[styles.icon, { backgroundColor: light ? HOME_CARD.iconWellLight : HOME_CARD.iconWell }]}>
          <MaterialIcons name={icon} size={19} color={look.text} />
        </View>
        <MaterialIcons name="chevron-right" size={22} color={look.text2} />
      </View>
      <Text style={[styles.tileTitle, { color: look.text }]}>{title}</Text>
      <Text style={[styles.rowDetail, { color: look.text2 }]}>{detail}</Text>
    </Pressable>
  );
}

// A button on a Flighty-style card, as its "All Flight Stats": translucent
// white with a fine edge, the label on the left, a chevron on the right.
// `strong`: the card's main action, a little brighter; `filled`: the
// page's main action, white with dark text (the Challenge's Fly).
export function CardButton({
  icon,
  label,
  onPress,
  strong,
  filled,
}: {
  icon?: Icon;
  label: string;
  onPress: () => void;
  strong?: boolean;
  filled?: boolean;
}) {
  const ink = filled ? HOME.onAccent : HOME.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.cardButton,
        strong && styles.cardButtonStrong,
        filled && styles.cardButtonFilled,
        pressed && { backgroundColor: filled ? HOME_CARD.buttonFilledPressed : HOME_CARD.buttonPressed },
      ]}
    >
      {icon ? <MaterialIcons name={icon} size={20} color={ink} /> : null}
      <Text style={[styles.cardButtonText, { color: ink }]} numberOfLines={1}>
        {label}
      </Text>
      <MaterialIcons name="chevron-right" size={24} color={ink} />
    </Pressable>
  );
}

export function Tiles({ children }: { children: React.ReactNode }) {
  return <View style={styles.tiles}>{children}</View>;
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
    color: alpha(HOME.onAccent, 0.78),
    fontSize: 14,
    lineHeight: 19,
  },
  tiles: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  tile: {
    flex: 1,
    padding: SPACING.lg,
    gap: 3,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  tilePressed: {
    opacity: 0.85,
  },
  cardButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 52,
    paddingHorizontal: SPACING.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: HOME_CARD.buttonEdge,
    backgroundColor: HOME_CARD.button,
  },
  cardButtonStrong: {
    backgroundColor: HOME_CARD.buttonPressed,
  },
  cardButtonFilled: {
    backgroundColor: HOME_CARD.buttonFilled,
    borderColor: HOME_CARD.buttonFilled,
  },
  cardButtonText: {
    flex: 1,
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  tileTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
});
