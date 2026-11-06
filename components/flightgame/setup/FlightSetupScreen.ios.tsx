// The approach setup on iOS: the same choices as FlightSetupScreen.tsx, with
// SwiftUI wheel pickers for the distance and the intercept angle, segmented
// controls for the side and the stick, menus for the wind and the turbulence
// (wheels would crowd an iPhone), and Liquid Glass panels over a dark
// backdrop. The map is the shared NavDisplay. On the iPad (a window 900 pt
// wide or more) the map and the controls sit side by side. The app opens
// here; the header's menu button leads to the other modules.
import React, { useMemo, useState } from "react";
import { LayoutChangeEvent, StatusBar, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Host, Picker, Text as SwiftText } from "@expo/ui/swift-ui";
import { clipped, disabled, frame, labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";

import { Glass, GlassButton } from "@/components/ios/Glass";
import {
  DEFAULT_SENSITIVITY,
  parseSensitivity,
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
import { COLORS, PFD_FONT, TYPE } from "@/components/flightgame/theme";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";
import { windText, type Turbulence } from "@/sim/world/wind";

// As in FlightSetupScreen.tsx.
const CODE_VERSION = (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";
const DISTANCES = Array.from({ length: 19 }, (_, i) => i + 2); // 2–20 NM
const ANGLES = Array.from({ length: 19 }, (_, i) => i * 5); // 0–90°
const RUNWAY_ID = String(Math.round((defaultILS.runwayCourseRad * 180) / Math.PI / 10)).padStart(2, "0");
const GS_INTERCEPT_NM =
  ((A320CEO_CFM56.initAltFt / M_TO_FT - defaultILS.tch_m) / Math.tan((defaultILS.glidePathDeg * Math.PI) / 180)) / NM_TO_M;
const confName = (conf: string, gearDown: boolean) =>
  `${conf === "0" ? "Clean" : `CONF ${conf}`}${gearDown ? ", gear down" : ""}`;

const C = {
  text: "#ffffff",
  secondary: "rgba(235, 235, 245, 0.62)",
  accent: "#0A84FF",
  backdrop:
    "radial-gradient(circle at 15% 0%, rgba(10, 132, 255, 0.32) 0%, rgba(10, 132, 255, 0) 50%), " +
    "radial-gradient(circle at 100% 70%, rgba(48, 209, 88, 0.12) 0%, rgba(48, 209, 88, 0) 45%), " +
    "linear-gradient(180deg, #0b1626 0%, #06090e 60%, #030405 100%)",
};
const WHEEL_H = 128;
const WIDE_MIN = 900;
const PANEL_W = 400;

export default function FlightSetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= WIDE_MIN;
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
    <View style={[styles.root, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 8 }]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <GlassButton scheme="dark" onPress={() => router.push("/menu")} accessibilityLabel="Menu" radius={22} style={styles.back}>
          <SymbolView name="line.3.horizontal" size={18} tintColor={C.text} weight="semibold" />
        </GlassButton>
        <View>
          <Text style={styles.title}>Approach setup</Text>
          <Text style={styles.subtitle}>ILS RWY {RUNWAY_ID}</Text>
        </View>
      </View>

      <View style={wide ? styles.sideBySide : styles.stacked}>
        <Glass scheme="dark" radius={28} style={styles.chartGlass}>
          <View style={styles.chart} onLayout={onChartLayout}>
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
        </Glass>

        <Glass scheme="dark" radius={28} style={[styles.panel, wide && styles.panelWide]}>
          <View style={styles.wheels}>
            <View style={styles.wheel}>
              <Text style={styles.label}>DISTANCE ON FINAL</Text>
              <Host colorScheme="dark" style={{ height: WHEEL_H }}>
                <Picker
                  selection={dist}
                  onSelectionChange={(v) => setDist(Number(v))}
                  modifiers={[pickerStyle("wheel"), labelsHidden(), frame({ height: WHEEL_H }), clipped()]}
                >
                  {DISTANCES.map((d) => (
                    <SwiftText key={d} modifiers={[tag(d)]}>{`${d} NM`}</SwiftText>
                  ))}
                </Picker>
              </Host>
            </View>
            <View style={styles.wheel}>
              <Text style={styles.label}>INTERCEPT ANGLE</Text>
              <Host colorScheme="dark" style={{ height: WHEEL_H }}>
                <Picker
                  selection={angle}
                  onSelectionChange={(v) => setAngle(Number(v))}
                  modifiers={[pickerStyle("wheel"), labelsHidden(), frame({ height: WHEEL_H }), clipped()]}
                >
                  {ANGLES.map((a) => (
                    <SwiftText key={a} modifiers={[tag(a)]}>{a === 0 ? "0° · on LOC" : `${a}°`}</SwiftText>
                  ))}
                </Picker>
              </Host>
            </View>
          </View>

          <View style={styles.menus}>
            <View style={styles.menu}>
              <Text style={styles.label}>WIND (TOWER)</Text>
              <Host colorScheme="dark" matchContents={{ vertical: true }}>
                <Picker
                  selection={windIndex}
                  onSelectionChange={(v) => setWindIndex(Number(v))}
                  modifiers={[pickerStyle("menu"), labelsHidden()]}
                >
                  {WIND_PRESETS.map((w, i) => (
                    <SwiftText key={i} modifiers={[tag(i)]}>{windLabel(w)}</SwiftText>
                  ))}
                </Picker>
              </Host>
            </View>
            <View style={styles.menu}>
              <Text style={styles.label}>TURBULENCE</Text>
              <Host colorScheme="dark" matchContents={{ vertical: true }}>
                <Picker
                  selection={turbulence}
                  onSelectionChange={(v) => setTurbulence(TURBULENCE.find((t) => t.value === v)?.value ?? "NONE")}
                  modifiers={[pickerStyle("menu"), labelsHidden()]}
                >
                  {TURBULENCE.map((t) => (
                    <SwiftText key={t.value} modifiers={[tag(t.value)]}>{t.label}</SwiftText>
                  ))}
                </Picker>
              </Host>
            </View>
          </View>

          <View style={[styles.sideRow, angle === 0 && styles.dim]}>
            <Text style={styles.label}>JOIN FROM</Text>
            <Host colorScheme="dark" matchContents={{ vertical: true }} style={styles.segment}>
              <Picker
                selection={side}
                onSelectionChange={(v) => setSide(v === "L" ? "L" : "R")}
                modifiers={[pickerStyle("segmented"), disabled(angle === 0)]}
              >
                <SwiftText modifiers={[tag("L")]}>Left</SwiftText>
                <SwiftText modifiers={[tag("R")]}>Right</SwiftText>
              </Picker>
            </Host>
          </View>

          <View style={styles.sideRow}>
            <Text style={styles.label}>STICK SENSITIVITY</Text>
            <Host colorScheme="dark" matchContents={{ vertical: true }} style={styles.segmentWide}>
              <Picker
                selection={sens}
                onSelectionChange={(v) => setSens(parseSensitivity(String(v)))}
                modifiers={[pickerStyle("segmented")]}
              >
                {STICK_SENSITIVITIES.map((o) => (
                  <SwiftText key={o.value} modifiers={[tag(o.value)]}>
                    {o.label}
                  </SwiftText>
                ))}
              </Picker>
            </Host>
          </View>

          <View>
            <Text style={styles.where}>{where}</Text>
            <Text style={styles.plan}>{how}</Text>
            <Text style={styles.how}>{weather}</Text>
          </View>

          {wide && <View style={styles.spacer} />}
          <GlassButton scheme="dark" onPress={play} tint={C.accent} radius={26} style={styles.start} accessibilityLabel="Start approach">
            <SymbolView name="airplane" size={18} tintColor={C.text} weight="semibold" />
            <Text style={styles.startText}>Start approach</Text>
          </GlassButton>
          <Text style={styles.code}>code {CODE_VERSION}</Text>
        </Glass>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 12,
    gap: 12,
    backgroundColor: "#05080d",
    experimental_backgroundImage: C.backdrop,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 2,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    ...TYPE.title,
    color: C.text,
  },
  subtitle: {
    ...TYPE.subtitle,
    color: C.secondary,
  },
  stacked: {
    flex: 1,
    gap: 12,
  },
  sideBySide: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  chartGlass: {
    flex: 1,
    padding: 6,
  },
  panelWide: {
    width: PANEL_W,
  },
  spacer: {
    flex: 1,
  },
  chart: {
    flex: 1,
    borderRadius: 22,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: COLORS.black,
  },
  panel: {
    padding: 16,
    gap: 12,
  },
  wheels: {
    flexDirection: "row",
    gap: 10,
  },
  wheel: {
    flex: 1,
    gap: 2,
  },
  menus: {
    flexDirection: "row",
    gap: 10,
  },
  menu: {
    flex: 1,
    gap: 4,
    alignItems: "flex-start",
  },
  label: {
    ...TYPE.label,
    color: C.secondary,
  },
  sideRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dim: {
    opacity: 0.4,
  },
  segment: {
    width: 190,
  },
  segmentWide: {
    width: 220,
  },
  where: {
    ...TYPE.body,
    color: C.text,
  },
  how: {
    ...TYPE.detail,
    color: C.secondary,
    marginTop: 2,
  },
  // The planned heading, altitude, configuration and speed: selected values
  // in cyan, as on the FCU.
  plan: {
    ...TYPE.detail,
    color: COLORS.cyan,
    fontFamily: PFD_FONT,
    fontSize: 12,
    marginTop: 2,
  },
  start: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startText: {
    ...TYPE.button,
    color: C.text,
  },
  code: {
    marginTop: -6,
    textAlign: "center",
    color: C.secondary,
    opacity: 0.6,
    fontFamily: PFD_FONT,
    fontSize: 10,
  },
});
