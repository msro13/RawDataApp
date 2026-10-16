// The Task Sharing home on Android and the web: Practice and Quiz, then the
// flight phases by stage of flight, each with its duties split between the
// two pilots. (iOS: PhaseListScreen.ios.tsx.)
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  useColorScheme,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { phaseStages, totalItems, type PhaseSummary } from "@/components/tasksharing/phaseStages";

type IconName = React.ComponentProps<typeof MaterialIcons>["name"];
type Colors = typeof lightColors;

// The phases' SF Symbols (data/tasksharing.ts) as Material icons; a symbol
// missing here shows as a plane.
const MATERIAL_ICONS: Record<string, IconName> = {
  "eye.fill": "visibility",
  checklist: "checklist",
  "figure.walk": "directions-walk",
  airplane: "flight",
  "arrow.backward.circle": "arrow-circle-left",
  "engine.combustion.fill": "power-settings-new",
  "checkmark.circle": "task-alt",
  "road.lanes": "route",
  "list.bullet.clipboard": "assignment",
  "airplane.departure": "flight-takeoff",
  "arrow.up.forward": "trending-up",
  "arrow.right": "trending-flat",
  map: "map",
  "arrow.down.right": "trending-down",
  "airplane.arrival": "flight-land",
  "arrow.down.to.line": "vertical-align-bottom",
  "arrow.uturn.up": "call-missed-outgoing",
  "arrow.down": "arrow-downward",
  parkingsign: "local-parking",
  "lock.fill": "lock",
};

// A pressable with the platform's feedback: the ripple on Android; elsewhere
// a fill under the pointer and a darker one while pressed.
function Tappable({
  colors,
  style,
  children,
  ...rest
}: {
  colors: Colors;
  style: StyleProp<ViewStyle>;
  onPress: () => void;
  accessibilityLabel: string;
  children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      android_ripple={{ color: colors.pressed }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        style,
        Platform.OS !== "android" && (pressed || hovered)
          ? { backgroundColor: pressed ? colors.pressed : colors.hover }
          : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

function ModeCard({
  colors,
  icon,
  tint,
  title,
  sub,
  onPress,
}: {
  colors: Colors;
  icon: IconName;
  tint: string;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  return (
    <View style={[styles.modeBox, { backgroundColor: colors.card }]}>
      <Tappable colors={colors} style={styles.mode} onPress={onPress} accessibilityLabel={`${title}: ${sub}`}>
        <View style={[styles.modeIcon, { backgroundColor: tint }]}>
          <MaterialIcons name={icon} size={22} color="#fff" />
        </View>
        <Text style={[styles.modeTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.modeSub, { color: colors.secondaryText }]}>{sub}</Text>
      </Tappable>
    </View>
  );
}

// Who does the phase's items, dotted in the duty tables' colours:
// "● CM1 6  ● CM2 5  ● Both 8".
function Roles({ entry, colors }: { entry: PhaseSummary; colors: Colors }) {
  return (
    <View style={styles.roles}>
      {entry.roles
        .filter((r) => r.count > 0)
        .map((r) => (
          <View key={r.side} style={styles.role}>
            <View style={[styles.dot, { backgroundColor: colors[r.side] }]} />
            <Text style={[styles.meta, { color: colors.secondaryText }]}>
              {r.label} {r.count}
            </Text>
          </View>
        ))}
    </View>
  );
}

export default function PhaseListScreen() {
  const router = useRouter();
  const colors = useColorScheme() === "dark" ? darkColors : lightColors;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.intro, { color: colors.secondaryText }]}>
        A350 FCOM crew duties by flight phase
      </Text>

      <View style={styles.modes}>
        <ModeCard
          colors={colors}
          icon="touch-app"
          tint={colors.accent}
          title="Practice"
          sub="Phase by phase, tap to reveal"
          onPress={() => router.push({ pathname: "/tasksharing/practice" })}
        />
        <ModeCard
          colors={colors}
          icon="quiz"
          tint={colors.quiz}
          title="Quiz"
          sub="All phases, pick who does it"
          onPress={() => router.push({ pathname: "/tasksharing/quiz" })}
        />
      </View>

      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Flight phases
        </Text>
        <Text style={[styles.titleNote, { color: colors.secondaryText }]}>{totalItems} items</Text>
      </View>

      {phaseStages.map((stage) => (
        <View key={stage.title}>
          <Text style={[styles.stage, { color: colors.secondaryText }]} accessibilityRole="header">
            {stage.title.toUpperCase()}
          </Text>
          <View style={[styles.group, { backgroundColor: colors.card }]}>
            {stage.phases.map((entry, index) => (
              <Tappable
                key={entry.phase.id}
                colors={colors}
                style={styles.row}
                onPress={() =>
                  router.push({
                    pathname: "/tasksharing/browse",
                    params: { phaseId: entry.phase.id },
                  })
                }
                accessibilityLabel={entry.accessibilityLabel}
              >
                <View style={[styles.icon, { backgroundColor: colors.accentFill }]}>
                  <MaterialIcons
                    name={MATERIAL_ICONS[entry.phase.icon] ?? "flight"}
                    size={20}
                    color={colors.accent}
                  />
                </View>
                <View style={styles.info}>
                  <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                    {entry.phase.name}
                  </Text>
                  <Roles entry={entry} colors={colors} />
                </View>
                <View style={styles.trail}>
                  <Text style={[styles.count, { color: colors.secondaryText }]}>{entry.total}</Text>
                  <MaterialIcons name="chevron-right" size={22} color={colors.chevron} />
                </View>
                {index < stage.phases.length - 1 && (
                  <View style={[styles.separator, { backgroundColor: colors.separator }]} />
                )}
              </Tappable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#6c6c70", // darker than the system grey: 4.5:1 on the background
  chevron: "#aeaeb2",
  separator: "#c6c6c8",
  hover: "rgba(120, 120, 128, 0.08)",
  pressed: "rgba(120, 120, 128, 0.18)",
  accent: "#007AFF",
  accentFill: "rgba(0, 122, 255, 0.12)",
  quiz: "#5856D6",
  // The duty tables' colours: CM1 or PF, CM2 or PM, both.
  left: "#007AFF",
  right: "#FF9500",
  both: "#34C759",
};

const darkColors: Colors = {
  bg: "#000000",
  card: "#1c1c1e",
  text: "#ffffff",
  secondaryText: "#98989f",
  chevron: "#636366",
  separator: "#38383a",
  hover: "rgba(120, 120, 128, 0.16)",
  pressed: "rgba(120, 120, 128, 0.3)",
  accent: "#0A84FF",
  accentFill: "rgba(10, 132, 255, 0.2)",
  quiz: "#5E5CE6",
  left: "#0A84FF",
  right: "#FF9F0A",
  both: "#30D158",
};

const ICON = 36;
const PAD = 16;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: PAD,
    paddingTop: 12,
    paddingBottom: 40,
  },
  intro: {
    fontSize: 15,
    marginBottom: 16,
  },
  modes: {
    flexDirection: "row",
    gap: 12,
  },
  modeBox: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  mode: {
    flex: 1,
    padding: 16,
    gap: 4,
  },
  modeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  modeTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  modeSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 32,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  titleNote: {
    fontSize: 15,
  },
  stage: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    paddingHorizontal: PAD,
    paddingTop: 20,
    paddingBottom: 8,
  },
  group: {
    borderRadius: 16,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: PAD,
    gap: 12,
  },
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
  },
  roles: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 10,
    rowGap: 2,
    marginTop: 3,
  },
  role: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  meta: {
    fontSize: 13,
  },
  trail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginRight: -6, // the chevron glyph's own margin
  },
  count: {
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  separator: {
    position: "absolute",
    left: PAD + ICON + 12,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
