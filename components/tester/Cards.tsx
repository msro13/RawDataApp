// The menus' building blocks (29 Dec 2026, the user: "redesign the menus to
// look like menus Apple would use for its software", from their screenshots
// of Apple Games, Apple Support and the App Store): a grouped card and its
// rows, a section's heading that can open its own page, the wide card in its
// icon's light (Apple Games' Library), the row with its button (its games),
// the shelf of cards that runs off the page's side (Support's devices), and
// the icon's tile. A thing to do has its icon and hue from
// components/ui/activities.ts. Whole cards and rows are pressed as one; the
// buttons on them are the system's (components/ui/Buttons).
import React, { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { SPACING, type Hue } from "@/components/flightgame/theme";
import Glyph, { type GlyphName } from "@/components/ui/Glyph";
import { PillButton } from "@/components/ui/Buttons";
import { gradient } from "@/components/ui/gradient";
import { lookStyles, useLook } from "@/components/ui/scheme";

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

// A section's heading. `onPress`: it opens the section's own page, with the
// system's chevron beside the words. `eyebrow`: a grey line over it saying
// where it comes from, with its icon. `detail`: a grey line under it.
export function SectionLabel({ children, onPress, eyebrow, icon, detail, right }: {
  children: string;
  onPress?: () => void;
  eyebrow?: string;
  icon?: GlyphName;
  detail?: string;
  right?: React.ReactNode;
}) {
  const { HOME } = useLook();
  const styles = useStyles();
  const words = (
    <>
      {eyebrow ? (
        <View style={styles.eyebrow}>
          {icon ? <Glyph name={icon} size={16} color={HOME.text2} /> : null}
          <Text style={styles.eyebrowText}>{eyebrow}</Text>
        </View>
      ) : null}
      <View style={styles.sectionLine}>
        <Text style={styles.section} accessibilityRole={onPress ? undefined : "header"}>
          {children}
        </Text>
        {onPress ? <Glyph name="chevron-right" size={Platform.OS === "ios" ? 16 : 26} color={HOME.text3} weight="bold" /> : null}
      </View>
      {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
    </>
  );
  return (
    <View style={styles.sectionRow}>
      {onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={children} hitSlop={10} style={({ pressed }) => [styles.sectionWords, pressed && styles.dim]}>
          {words}
        </Pressable>
      ) : (
        <View style={styles.sectionWords}>{words}</View>
      )}
      {right}
    </View>
  );
}

// Over one control or a question: smaller than a section's heading.
export function FieldLabel({ children }: { children: string }) {
  const styles = useStyles();
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

// A control in a card, under what it is.
export function Field({ label, first, children }: { label: string; first?: boolean; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.field}>
      {first ? null : <View style={styles.fieldRule} />}
      <Text style={styles.fieldName}>{label}</Text>
      {children}
    </View>
  );
}

// Under a card, as iOS's settings explain a group.
export function Footnote({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return <Text style={styles.footnote}>{children}</Text>;
}

// An icon in white on its hue, shaped as an app's icon.
export function IconTile({ icon, hue, size = 32 }: { icon: GlyphName; hue: Hue; size?: number }) {
  const { HUE } = useLook();
  return (
    <View style={[tile, { width: size, height: size, borderRadius: size * 0.235 }, gradient(HUE[hue].tile)]}>
      <Glyph name={icon} size={size * 0.58} color="#FFFFFF" />
    </View>
  );
}
const tile: ViewStyle = { alignItems: "center", justifyContent: "center", borderCurve: "continuous" };

// A row of a grouped card. `hue`: its icon on a tile of that colour, for what
// is a thing of its own (a setting, an exercise). Without, the icon stands
// bare in `tint`, which says something (a result, a place on the ranking),
// or in grey. `titleTint`: the title's, for the pilot's own place.
export function Row({
  icon,
  hue,
  tint,
  title,
  titleTint,
  detail,
  value,
  onPress,
  first,
  destructive,
  right,
  lead,
}: {
  icon?: GlyphName;
  hue?: Hue;
  tint?: string;
  title: string;
  titleTint?: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  first?: boolean; // no separator above
  destructive?: boolean;
  right?: React.ReactNode; // in the chevron's place
  lead?: React.ReactNode; // in the icon's place
}) {
  const { HOME } = useLook();
  const styles = useStyles();
  const well = lead ?? (icon ? hue ? <IconTile icon={icon} hue={hue} /> : <Glyph name={icon} size={24} color={destructive ? HOME.red : tint ?? HOME.text2} weight="medium" /> : null);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {well ? <View style={styles.well}>{well}</View> : null}
      <View style={[styles.rowBody, !first && styles.separator]}>
        <View style={styles.rowText}>
          <Text style={[styles.rowTitle, !!detail && styles.rowTitleOver, { color: destructive ? HOME.red : titleTint ?? HOME.text }]}>{title}</Text>
          {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
        </View>
        {value ? <Text style={styles.value}>{value}</Text> : null}
        {right ?? (onPress && !destructive ? <Chevron /> : null)}
      </View>
    </Pressable>
  );
}

// The pilot's figures in a card, three across, each over its label.
export function Figures({ items }: { items: readonly { value: string; label: string }[] }) {
  const styles = useStyles();
  return (
    <View style={styles.figures}>
      {items.map((f) => (
        <View key={f.label} style={[styles.figure, items.length === 2 && styles.figureWide]} accessible accessibilityLabel={`${f.value} ${f.label}`}>
          <Text style={styles.figureValue} numberOfLines={1} adjustsFontSizeToFit>{f.value}</Text>
          <Text style={styles.figureLabel}>{f.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function Chevron({ color }: { color?: string }) {
  const { HOME } = useLook();
  return <Glyph name="chevron-right" size={Platform.OS === "ios" ? 13 : 22} color={color ?? HOME.text3} />;
}

// A thing to do with its own button (Apple Games' list): the icon's tile
// large, the name, a line about it, and a capsule that does it at once. The
// row opens what the button does not: its page.
export function PlayRow({ icon, hue, title, detail, action, actionLabel, onAction, onPress, first }: {
  icon: GlyphName;
  hue: Hue;
  title: string;
  detail?: string;
  action: string;
  actionLabel?: string; // for VoiceOver, where the word alone does not say it
  onAction: () => void;
  onPress?: () => void;
  first?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress ?? onAction}
      accessibilityRole="button"
      accessibilityLabel={[title, detail].filter(Boolean).join(". ")}
      style={({ pressed }) => [styles.play, pressed && styles.pressed]}
    >
      <View style={styles.playIcon}>
        <IconTile icon={icon} hue={hue} size={56} />
      </View>
      <View style={[styles.playBody, !first && styles.separator]}>
        <View style={styles.rowText}>
          <Text style={styles.playTitle} numberOfLines={2}>{title}</Text>
          {detail ? <Text style={styles.playDetail} numberOfLines={4}>{detail}</Text> : null}
        </View>
        <PillButton small dark text="subheadline" title={action} accessibilityLabel={actionLabel ?? `${action}, ${title}`} onPress={onAction} style={styles.capsule} />
      </View>
    </Pressable>
  );
}

// The wide card in its icon's light: one of a page's main ways in.
export function TintCard({ icon, hue, title, detail, onPress }: { icon: GlyphName; hue: Hue; title: string; detail: string; onPress: () => void }) {
  const { HUE, INK } = useLook();
  const styles = useStyles();
  return (
    <Giving label={`${title}. ${detail}`} onPress={onPress} style={[styles.tint, { backgroundColor: HUE[hue].cardDim }, gradient(HUE[hue].card)]}>
      <IconTile icon={icon} hue={hue} size={48} />
      <View style={styles.rowText}>
        <Text style={styles.tintTitle}>{title}</Text>
        <Text style={[styles.tintDetail, { color: HUE[hue].words }]}>{detail}</Text>
      </View>
      <Chevron color={INK.text} />
    </Giving>
  );
}

// A card of a shelf: its picture or its icon's tile over its name and a line
// about it, in the middle as Support's devices. `on`: the one chosen.
export function ShelfCard({ width, picture, icon, hue, title, detail, on, onPress, label }: {
  width: number;
  picture?: React.ReactNode;
  icon?: GlyphName;
  hue?: Hue;
  title: string;
  detail?: string;
  on?: boolean;
  onPress: () => void;
  label?: string;
}) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <Giving label={label ?? [title, detail].filter(Boolean).join(". ")} selected={on} onPress={onPress} style={[styles.shelfCard, { width }]}>
      {picture ?? (icon && hue ? <View style={styles.shelfIcon}><IconTile icon={icon} hue={hue} size={56} /></View> : null)}
      <Text style={styles.shelfTitle} numberOfLines={2}>{title}</Text>
      {detail ? <Text style={styles.shelfDetail} numberOfLines={2}>{detail}</Text> : null}
      {on ? <Glyph name="check-circle" size={22} color={HOME.sky} style={styles.shelfOn} /> : null}
    </Giving>
  );
}

// Cards side by side, running off the page's side: the page's margins are
// the shelf's own, so a card slides under the screen's edge. `width` is what
// shows of the page; the cards take their own from `shelfCardWidth`.
export function Shelf({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.shelf} contentContainerStyle={styles.shelfContent}>
      {children}
    </ScrollView>
  );
}

// Two in sight and the edge of a third, which says there is more.
export const shelfCardWidth = (page: number) => Math.round(Math.min(220, Math.max(136, (page - 20 - 2 * SPACING.md - 14) / 2)));

// Under the finger a whole card gives a little.
const GIVE = { transitionProperty: "transform", transitionDuration: 120, transitionTimingFunction: "ease-out" } as const;
export function Giving({ label, selected, onPress, style, children }: { label: string; selected?: boolean; onPress: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const [pressed, setPressed] = useState(false);
  const still = useReducedMotion();
  return (
    <Pressable onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={selected === undefined ? undefined : { selected }}>
      <Animated.View style={[style, GIVE, { transform: [{ scale: pressed && !still ? 0.975 : 1 }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  card: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: SPACING.md,
    marginTop: SPACING.xl,
  },
  sectionWords: {
    flexShrink: 1,
    gap: 2,
  },
  sectionLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  section: {
    flexShrink: 1,
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  sectionDetail: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  eyebrowText: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "600",
  },
  dim: {
    opacity: 0.6,
  },
  fieldLabel: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginTop: SPACING.lg,
  },
  field: {
    gap: SPACING.sm + 2,
    padding: SPACING.lg,
  },
  fieldRule: {
    position: "absolute",
    top: 0,
    left: SPACING.lg,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: HOME.edge,
  },
  fieldName: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  footnote: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: SPACING.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: SPACING.md + 2,
    paddingLeft: SPACING.lg,
  },
  well: {
    width: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  // The line between two rows starts under the words, as iOS's.
  rowBody: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    minHeight: 54,
    paddingVertical: SPACING.md,
    paddingRight: SPACING.lg,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  pressed: {
    backgroundColor: HOME.cardPressed,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: HOME.text,
    fontSize: 17,
    lineHeight: 22,
  },
  rowTitleOver: {
    fontWeight: "600",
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
  figures: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: SPACING.lg,
    padding: SPACING.lg,
  },
  figure: {
    width: "33.33%",
    paddingRight: SPACING.sm,
    gap: 2,
  },
  figureWide: {
    width: "50%",
  },
  figureValue: {
    color: HOME.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  figureLabel: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 17,
  },
  play: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: SPACING.md + 2,
    paddingLeft: SPACING.lg,
  },
  playIcon: {
    justifyContent: "center",
  },
  playBody: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 84,
    paddingVertical: SPACING.md + 2,
    paddingRight: SPACING.lg,
  },
  playTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 21,
  },
  playDetail: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 18,
  },
  capsule: {
    height: 34,
    borderRadius: 17,
    minWidth: 72,
    paddingHorizontal: SPACING.lg,
  },
  tint: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
    minHeight: 84,
    paddingVertical: SPACING.lg,
    paddingLeft: SPACING.lg + 2,
    paddingRight: SPACING.lg + 2,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  tintTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 22,
  },
  tintDetail: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "500",
  },
  shelf: {
    marginHorizontal: -INK.margin,
    flexGrow: 0,
  },
  shelfContent: {
    paddingHorizontal: INK.margin,
    gap: SPACING.md,
    alignItems: "stretch",
  },
  shelfCard: {
    flexGrow: 1,
    alignItems: "center",
    gap: 2,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
  },
  shelfIcon: {
    marginBottom: SPACING.md,
  },
  shelfTitle: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 20,
    textAlign: "center",
  },
  shelfDetail: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 17,
    textAlign: "center",
  },
  shelfOn: {
    position: "absolute",
    top: SPACING.md,
    right: SPACING.md,
  },
}));
