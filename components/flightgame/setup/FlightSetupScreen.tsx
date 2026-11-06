// Before the flight game: where to start the approach. The pilot picks the
// distance on final where the aircraft joins the localizer (2–20 NM) and the
// intercept angle (0°, established, to 90°) with the platform's own pickers,
// the side to join from, the tower's wind and the turbulence, and the
// sidestick's sensitivity; the navigation display shows the result. The app
// opens here; the header's menu button leads to the other modules.
import React, { useMemo, useState } from "react";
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
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import {
  DEFAULT_SENSITIVITY,
  STICK_SENSITIVITIES,
  type StickSensitivity,
} from "@/components/flightgame/controls/sensitivity";
import NavDisplay from "@/components/flightgame/setup/NavDisplay";
import {
  DEFAULT_TURBULENCE,
  DEFAULT_WIND,
  TURBULENCE,
  WIND_PRESETS,
  windLabel,
  windSummary,
} from "@/components/flightgame/setup/weather";
import { COLORS, PFD_FONT, RADIUS, SPACING, TYPE, UI } from "@/components/flightgame/theme";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";
import { windText, type Turbulence } from "@/sim/world/wind";

// The code the app was built from (app.config.js), to tell versions apart.
const CODE_VERSION = (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";
const DISTANCES = Array.from({ length: 19 }, (_, i) => i + 2); // 2–20 NM
const ANGLES = Array.from({ length: 19 }, (_, i) => i * 5); // 0–90°
const RUNWAY_ID = String(Math.round((defaultILS.runwayCourseRad * 180) / Math.PI / 10)).padStart(2, "0");
// Where the glideslope meets the game's 3,000 ft.
const GS_INTERCEPT_NM =
  ((A320CEO_CFM56.initAltFt / M_TO_FT - defaultILS.tch_m) / Math.tan((defaultILS.glidePathDeg * Math.PI) / 180)) / NM_TO_M;

const confName = (conf: string, gearDown: boolean) =>
  `${conf === "0" ? "Clean" : `CONF ${conf}`}${gearDown ? ", gear down" : ""}`;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.pickerBox}>{children}</View>
    </View>
  );
}

// A row of choices, one of them on.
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
  const router = useRouter();
  const [dist, setDist] = useState(10);
  const [angle, setAngle] = useState(0);
  const [side, setSide] = useState<GameStart["side"]>("R");
  const [windIndex, setWindIndex] = useState(DEFAULT_WIND);
  const [turbulence, setTurbulence] = useState<Turbulence>(DEFAULT_TURBULENCE);
  const [sens, setSens] = useState<StickSensitivity>(DEFAULT_SENSITIVITY);
  const [chart, setChart] = useState({ w: 0, h: 0 });

  const wind = useMemo(() => ({ ...WIND_PRESETS[windIndex], turbulence }), [windIndex, turbulence]);
  const start: GameStart = { distNm: dist, angleDeg: angle, side, wind };
  const plan = useMemo(() => gameStartPlan({ distNm: dist, angleDeg: angle, side, wind }), [dist, angle, side, wind]);

  const onChartLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setChart({ w: Math.round(width), h: Math.round(height) });
  };

  const where =
    angle === 0
      ? `Established on the localizer at ${dist} NM${plan.onGlideslope ? ", on the glideslope" : ""}`
      : `Joining the localizer at ${dist} NM from the ${side === "R" ? "right" : "left"}, ${angle}° intercept`;
  const how = `HDG ${String(plan.headingDeg).padStart(3, "0")}° · ${plan.altFt.toLocaleString("en-GB")} ft · ${confName(plan.conf, plan.gearDown)} · ${plan.casKt} kt`;
  const turbulenceName = TURBULENCE.find((t) => t.value === turbulence)?.label.toLowerCase() ?? "no";
  const weather = `${windSummary(wind, defaultILS.runwayCourseRad * (180 / Math.PI))} · ${turbulenceName} turbulence`;

  const play = () =>
    router.push({
      pathname: "/flightgame/play",
      params: { dist: String(dist), angle: String(angle), side, wind: windText(wind), turb: turbulence, sens },
    });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Pressable
          onPress={() => router.push("/menu")}
          hitSlop={8}
          style={({ pressed }) => [styles.menu, pressed && styles.menuPressed]}
          accessibilityRole="button"
          accessibilityLabel="Menu"
        >
          <MaterialIcons name="menu" size={24} color={UI.text} />
        </Pressable>
        <Text style={styles.title}>Approach setup</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>ILS RWY {RUNWAY_ID}</Text>
        </View>
      </View>

      <View style={styles.chartCard} onLayout={onChartLayout}>
        {chart.w > 0 && (
          <NavDisplay
            width={chart.w}
            height={chart.h}
            start={start}
            plan={plan}
            runwayId={RUNWAY_ID}
            gsInterceptNm={GS_INTERCEPT_NM}
          />
        )}
      </View>

      <View style={styles.panel}>
        <View style={styles.pickers}>
          <Field label="DISTANCE ON FINAL">
            <Picker
              selectedValue={dist}
              onValueChange={(v) => setDist(Number(v))}
              mode="dropdown"
              dropdownIconColor={UI.text}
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
              dropdownIconColor={UI.text}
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
              dropdownIconColor={UI.text}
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
              dropdownIconColor={UI.text}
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
          <Text style={styles.fieldLabel}>STICK SENSITIVITY</Text>
          <Segment options={STICK_SENSITIVITIES} value={sens} onChange={setSens} />
        </View>

        <View style={styles.summary}>
          <Text style={styles.where}>{where}</Text>
          <Text style={styles.how}>{how}</Text>
          <Text style={styles.weather}>{weather}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.start, pressed && styles.startPressed]}
          onPress={play}
          accessibilityRole="button"
        >
          <MaterialIcons name="flight-land" size={22} color={UI.onAccent} />
          <Text style={styles.startText}>Start approach</Text>
        </Pressable>
        <Text style={styles.code}>code {CODE_VERSION}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: UI.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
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
    backgroundColor: UI.glass,
  },
  title: {
    ...TYPE.title,
    color: UI.text,
    flexShrink: 1,
  },
  badge: {
    marginLeft: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: UI.edge,
    backgroundColor: UI.field,
  },
  badgeText: {
    ...TYPE.subtitle,
    color: COLORS.cyan,
    fontFamily: PFD_FONT,
    fontWeight: undefined, // the font file carries the weight
  },
  chartCard: {
    flex: 1,
    marginHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: UI.edge,
    overflow: "hidden",
    backgroundColor: COLORS.black,
  },
  panel: {
    margin: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: UI.edge,
    backgroundColor: UI.card,
    gap: SPACING.md,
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
    color: UI.label,
  },
  pickerBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: UI.edge,
    backgroundColor: UI.field,
    overflow: "hidden",
  },
  picker: {
    color: UI.text,
    backgroundColor: "transparent",
    ...Platform.select({
      ios: { height: 132 },
      android: { height: 50 },
      default: { height: 44, borderWidth: 0, paddingHorizontal: 10, fontSize: 16 },
    }),
  },
  pickerItem: {
    color: UI.text,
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
    borderColor: UI.edge,
    backgroundColor: UI.field,
    padding: 2,
  },
  segmentItem: {
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  segmentOn: {
    backgroundColor: UI.accent,
  },
  segmentPressed: {
    backgroundColor: UI.edge,
  },
  segmentText: {
    color: UI.label,
    fontSize: 14,
    fontWeight: "700",
  },
  segmentTextOn: {
    color: UI.onAccent,
  },
  summary: {
    gap: 2,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: UI.edge,
  },
  where: {
    ...TYPE.body,
    color: UI.text,
  },
  // The planned heading, altitude, configuration and speed: selected values
  // in cyan, as on the FCU.
  how: {
    ...TYPE.detail,
    color: COLORS.cyan,
    fontFamily: PFD_FONT,
    fontSize: 12,
    marginTop: 2,
  },
  weather: {
    ...TYPE.detail,
    color: UI.label,
  },
  start: {
    height: 52,
    flexDirection: "row",
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: UI.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  startPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  startText: {
    ...TYPE.button,
    color: UI.onAccent,
    letterSpacing: 0.3,
  },
  code: {
    marginTop: -SPACING.xs,
    textAlign: "center",
    color: UI.label,
    opacity: 0.6,
    fontFamily: PFD_FONT,
    fontSize: 10,
  },
});
