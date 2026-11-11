// Before the flight game: where to start the approach. The first time (no
// saved choices, see choices.ts) it asks a few quick questions
// (QuickSetup.tsx); after that it opens here with the last choices. The
// pilot picks the distance on final where the aircraft joins the localizer
// (2–20 NM) and the intercept angle (0°, established, to 90°) with the
// platform's own pickers, the side to join from, the tower's wind and the
// turbulence, the visibility (with the cloud base, for the windshield's
// view) and the sidestick's sensitivity; the navigation display,
// drawn a quarter larger than its legible size, shows the result. The app
// opens here; the header's menu button leads to the other modules. The
// screen is paper (theme.ts PAPER): ivory and ink, the navigation display
// a black instrument in a dark bezel, and clay for the one button.
import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Picker } from "@react-native-picker/picker";
import Constants from "expo-constants";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { STICK_SENSITIVITIES, type StickSensitivity } from "@/components/flightgame/controls/sensitivity";
import { saveChoices, type SetupChoices } from "@/components/flightgame/setup/choices";
import { planText, RUNWAY_ID, weatherText } from "@/components/flightgame/setup/describe";
import NavDisplay from "@/components/flightgame/setup/NavDisplay";
import SetupFlow, { type SetupFormProps } from "@/components/flightgame/setup/SetupFlow";
import { TURBULENCE, VISIBILITY, WIND_PRESETS, windLabel, type Visibility } from "@/components/flightgame/setup/weather";
import { COLORS, PAPER, PFD_FONT, RADIUS, SPACING, TYPE } from "@/components/flightgame/theme";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";
import type { Turbulence } from "@/sim/world/wind";

// The code the app was built from (app.config.js), to tell versions apart.
const CODE_VERSION = (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";
const DISTANCES = Array.from({ length: 19 }, (_, i) => i + 2); // 2–20 NM
const ANGLES = Array.from({ length: 19 }, (_, i) => i * 5); // 0–90°
const ND_ZOOM = 1.25;
const BEZEL = 3; // the dark frame around the navigation display
// Where the glideslope meets the game's 3,000 ft.
const GS_INTERCEPT_NM =
  ((A320CEO_CFM56.initAltFt / M_TO_FT - defaultILS.tch_m) / Math.tan((defaultILS.glidePathDeg * Math.PI) / 180)) / NM_TO_M;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.pickerBox}>{children}</View>
    </View>
  );
}

// A row of choices, one of them on (in ink).
function Segment<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          style={({ pressed }) => [styles.segmentItem, value === o.value ? styles.segmentOn : pressed && styles.segmentPressed]}
          onPress={() => onChange(o.value)}
          accessibilityRole="button"
          accessibilityState={{ selected: value === o.value }}
        >
          <Text style={[styles.segmentText, value === o.value && styles.segmentTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const SIDES: { value: GameStart["side"]; label: string }[] = [
  { value: "L", label: "Left" },
  { value: "R", label: "Right" },
];

export default function FlightSetupScreen() {
  return <SetupFlow Form={SetupForm} gsInterceptNm={GS_INTERCEPT_NM} blank={styles.safe} />;
}

// The setup screen itself, from the saved or quick-setup choices.
function SetupForm({ initial, onStart, onQuickSetup, onMenu }: SetupFormProps) {
  const [dist, setDist] = useState(initial.dist);
  const [angle, setAngle] = useState(initial.angle);
  const [side, setSide] = useState<GameStart["side"]>(initial.side);
  const [windIndex, setWindIndex] = useState(initial.windIndex);
  const [turbulence, setTurbulence] = useState<Turbulence>(initial.turbulence);
  const [visibility, setVisibility] = useState<Visibility>(initial.visibility);
  const [sens, setSens] = useState<StickSensitivity>(initial.sens);
  const [chart, setChart] = useState({ w: 0, h: 0 });
  const choices: SetupChoices = { dist, angle, side, windIndex, turbulence, visibility, sens };

  // Every change on this screen is kept for next time.
  useEffect(() => {
    saveChoices({ dist, angle, side, windIndex, turbulence, visibility, sens });
  }, [dist, angle, side, windIndex, turbulence, visibility, sens]);

  const wind = useMemo(() => ({ ...WIND_PRESETS[windIndex], turbulence }), [windIndex, turbulence]);
  const start: GameStart = { distNm: dist, angleDeg: angle, side, wind };
  const plan = useMemo(() => gameStartPlan({ distNm: dist, angleDeg: angle, side, wind }), [dist, angle, side, wind]);

  const onChartLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setChart({ w: Math.round(width), h: Math.round(height) });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Pressable
          onPress={onMenu}
          hitSlop={8}
          style={({ pressed }) => [styles.menu, pressed && styles.menuPressed]}
          accessibilityRole="button"
          accessibilityLabel="Menu"
        >
          <MaterialIcons name="menu" size={24} color={PAPER.ink} />
        </Pressable>
        <Text style={styles.title}>Approach setup</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>ILS {RUNWAY_ID}</Text>
        </View>
      </View>

      <View style={styles.bezel}>
        <View style={styles.chart} onLayout={onChartLayout}>
          {chart.w > 0 && (
            <NavDisplay
              width={chart.w}
              height={chart.h}
              start={start}
              plan={plan}
              runwayId={RUNWAY_ID}
              gsInterceptNm={GS_INTERCEPT_NM}
              zoom={ND_ZOOM}
            />
          )}
        </View>
      </View>

      <View style={styles.panel}>
        <View style={styles.pickers}>
          <Field label="DISTANCE ON FINAL">
            <Picker
              selectedValue={dist}
              onValueChange={(v) => setDist(Number(v))}
              mode="dropdown"
              dropdownIconColor={PAPER.ink2}
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {DISTANCES.map((d) => (
                <Picker.Item key={d} label={`${d} NM`} value={d} />
              ))}
            </Picker>
          </Field>
          <Field label="INTERCEPT ANGLE">
            <Picker
              selectedValue={angle}
              onValueChange={(v) => setAngle(Number(v))}
              mode="dropdown"
              dropdownIconColor={PAPER.ink2}
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {ANGLES.map((a) => (
                <Picker.Item key={a} label={a === 0 ? "0° · on LOC" : `${a}°`} value={a} />
              ))}
            </Picker>
          </Field>
        </View>

        <View style={styles.pickers}>
          <Field label="WIND (TOWER)">
            <Picker
              selectedValue={windIndex}
              onValueChange={(v) => setWindIndex(Number(v))}
              mode="dropdown"
              dropdownIconColor={PAPER.ink2}
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {WIND_PRESETS.map((w, i) => (
                <Picker.Item key={i} label={windLabel(w)} value={i} />
              ))}
            </Picker>
          </Field>
          <Field label="TURBULENCE">
            <Picker
              selectedValue={turbulence}
              onValueChange={(v) => setTurbulence(v as Turbulence)}
              mode="dropdown"
              dropdownIconColor={PAPER.ink2}
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {TURBULENCE.map((t) => (
                <Picker.Item key={t.value} label={t.label} value={t.value} />
              ))}
            </Picker>
          </Field>
        </View>

        <View style={[styles.sideRow, angle === 0 && styles.disabled]} pointerEvents={angle === 0 ? "none" : "auto"}>
          <Text style={styles.fieldLabel}>JOIN FROM</Text>
          <Segment options={SIDES} value={side} onChange={setSide} />
        </View>

        <View style={styles.sideRow}>
          <Text style={styles.fieldLabel}>VISIBILITY</Text>
          <Segment options={VISIBILITY} value={visibility} onChange={setVisibility} />
        </View>

        <View style={styles.sideRow}>
          <Text style={styles.fieldLabel}>STICK SENSITIVITY</Text>
          <Segment options={STICK_SENSITIVITIES} value={sens} onChange={setSens} />
        </View>

        {/* Where and how it starts is the pickers' and the map's; this adds
            the plan and what the wind does on the runway. */}
        <View style={styles.summary}>
          <Text style={styles.how}>{planText(plan)}</Text>
          <Text style={styles.weather}>{weatherText(wind, turbulence, false)}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.start, pressed && styles.startPressed]}
          onPress={() => onStart(choices)}
          accessibilityRole="button"
        >
          <MaterialIcons name="flight-land" size={22} color={PAPER.onAccent} />
          <Text style={styles.startText}>Start approach</Text>
        </Pressable>
        <View style={styles.footer}>
          <Pressable onPress={() => onQuickSetup(choices)} hitSlop={8} accessibilityRole="button" style={styles.quickLink}>
            <MaterialIcons name="bolt" size={16} color={PAPER.accentText} />
            <Text style={styles.quickText}>Quick setup</Text>
          </Pressable>
          <Text style={styles.code}>code {CODE_VERSION}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PAPER.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    gap: SPACING.xs,
  },
  menu: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
  },
  menuPressed: {
    backgroundColor: PAPER.pressed,
  },
  title: {
    ...TYPE.serifTitle,
    color: PAPER.ink,
    flexShrink: 1,
  },
  badge: {
    marginLeft: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.card,
  },
  badgeText: {
    color: PAPER.ink2,
    fontFamily: PFD_FONT,
    fontSize: 12,
  },
  // The navigation display: a black instrument in a dark bezel on the paper.
  bezel: {
    flex: 1,
    marginHorizontal: SPACING.md,
    padding: BEZEL,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: PAPER.bezelEdge,
    backgroundColor: PAPER.bezel,
  },
  chart: {
    flex: 1,
    borderRadius: RADIUS.lg - BEZEL - 1,
    overflow: "hidden",
    backgroundColor: COLORS.black,
  },
  // Tight, so the map has the height.
  panel: {
    margin: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.card,
    gap: SPACING.sm,
  },
  pickers: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  field: {
    flex: 1,
    gap: SPACING.xs,
  },
  fieldLabel: {
    ...TYPE.label,
    color: PAPER.ink2,
  },
  pickerBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.field,
    overflow: "hidden",
  },
  picker: {
    color: PAPER.ink,
    backgroundColor: "transparent",
    ...Platform.select({
      ios: { height: 132 },
      android: { height: 50 },
      default: { height: 40, borderWidth: 0, paddingHorizontal: 10, fontSize: 15, fontFamily: PFD_FONT },
    }),
  },
  pickerItem: {
    color: PAPER.ink,
    fontFamily: PFD_FONT,
    fontSize: 20,
    height: 132,
  },
  sideRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  disabled: {
    opacity: 0.35,
  },
  segment: {
    flexDirection: "row",
    borderRadius: RADIUS.sm + 2, // the items' radius plus the padding
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.field,
    padding: 2,
  },
  segmentItem: {
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
  },
  segmentOn: {
    backgroundColor: PAPER.ink,
  },
  segmentPressed: {
    backgroundColor: PAPER.pressed,
  },
  segmentText: {
    color: PAPER.ink2,
    fontSize: 14,
    fontWeight: "600",
  },
  segmentTextOn: {
    color: PAPER.onInk,
  },
  summary: {
    gap: 2,
    paddingTop: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PAPER.edge,
  },
  // The planned heading, altitude, configuration and speed, in the
  // display's font.
  how: {
    ...TYPE.detail,
    color: PAPER.ink,
    fontFamily: PFD_FONT,
    fontSize: 11,
    letterSpacing: -0.2, // one line on a 390 pt wide phone
  },
  weather: {
    ...TYPE.detail,
    color: PAPER.ink2,
  },
  start: {
    height: 50,
    flexDirection: "row",
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: PAPER.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  startPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  startText: {
    ...TYPE.button,
    fontWeight: "600",
    color: PAPER.onAccent,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quickLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  quickText: {
    ...TYPE.subtitle,
    color: PAPER.accentText,
  },
  code: {
    color: PAPER.ink2,
    opacity: 0.7,
    fontFamily: PFD_FONT,
    fontSize: 10,
  },
});
