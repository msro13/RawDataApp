// The approach setup on iOS: the same choices as FlightSetupScreen.tsx, with
// SwiftUI wheel pickers for the distance and the intercept angle, segmented
// controls for the side and the stick, menus for the wind and the turbulence
// (wheels would crowd an iPhone), and Liquid Glass panels over a dark
// backdrop. The map is the shared NavDisplay, drawn a quarter larger than
// its legible size. On the iPad (a window 900 pt wide or more) the map and
// the controls sit side by side. As there, the first time (no saved
// choices) the shared QuickSetup asks a few quick questions instead. The
// app opens here; the header's menu button leads to the other modules.
import React, { useEffect, useMemo, useState } from "react";
import { LayoutChangeEvent, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { SymbolView } from "expo-symbols";
import { Host, Picker, Text as SwiftText } from "@expo/ui/swift-ui";
import { clipped, disabled, frame, labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";

import { Glass, GlassButton } from "@/components/ios/Glass";
import {
  parseSensitivity,
  STICK_SENSITIVITIES,
  type StickSensitivity,
} from "@/components/flightgame/controls/sensitivity";
import { saveChoices, type SetupChoices } from "@/components/flightgame/setup/choices";
import { planText, RUNWAY_ID, weatherText } from "@/components/flightgame/setup/describe";
import NavDisplay from "@/components/flightgame/setup/NavDisplay";
import SetupFlow, { type SetupFormProps } from "@/components/flightgame/setup/SetupFlow";
import {
  parseVisibility,
  TURBULENCE,
  VISIBILITY,
  WIND_PRESETS,
  windLabel,
  type Visibility,
} from "@/components/flightgame/setup/weather";
import { COLORS, PFD_FONT, TYPE } from "@/components/flightgame/theme";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";
import type { Turbulence } from "@/sim/world/wind";

// As in FlightSetupScreen.tsx.
const CODE_VERSION = (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";
const DISTANCES = Array.from({ length: 19 }, (_, i) => i + 2); // 2–20 NM
const ANGLES = Array.from({ length: 19 }, (_, i) => i * 5); // 0–90°
const ND_ZOOM = 1.25;
const GS_INTERCEPT_NM =
  ((A320CEO_CFM56.initAltFt / M_TO_FT - defaultILS.tch_m) / Math.tan((defaultILS.glidePathDeg * Math.PI) / 180)) / NM_TO_M;

const C = {
  text: "#ffffff",
  secondary: "rgba(235, 235, 245, 0.62)",
  accent: "#0A84FF",
  backdrop:
    "radial-gradient(circle at 15% 0%, rgba(10, 132, 255, 0.32) 0%, rgba(10, 132, 255, 0) 50%), " +
    "radial-gradient(circle at 100% 70%, rgba(48, 209, 88, 0.12) 0%, rgba(48, 209, 88, 0) 45%), " +
    "linear-gradient(180deg, #0b1626 0%, #06090e 60%, #030405 100%)",
};
const WHEEL_H = 112;
const WIDE_MIN = 900;
const PANEL_W = 400;

export default function FlightSetupScreen() {
  return <SetupFlow Form={SetupForm} gsInterceptNm={GS_INTERCEPT_NM} blank={styles.root} />;
}

// As in FlightSetupScreen.tsx: the screen itself, from the saved or
// quick-setup choices.
function SetupForm({ initial, onStart, onQuickSetup, onMenu }: SetupFormProps) {
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= WIDE_MIN;
  const [dist, setDist] = useState(initial.dist);
  const [angle, setAngle] = useState(initial.angle);
  const [side, setSide] = useState<GameStart["side"]>(initial.side);
  const [windIndex, setWindIndex] = useState(initial.windIndex);
  const [turbulence, setTurbulence] = useState<Turbulence>(initial.turbulence);
  const [visibility, setVisibility] = useState<Visibility>(initial.visibility);
  const [sens, setSens] = useState<StickSensitivity>(initial.sens);
  const [chart, setChart] = useState({ w: 0, h: 0 });
  const choices: SetupChoices = { dist, angle, side, windIndex, turbulence, visibility, sens };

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
    <View style={[styles.root, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 8 }]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <GlassButton scheme="dark" onPress={onMenu} accessibilityLabel="Menu" radius={22} style={styles.back}>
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
                zoom={ND_ZOOM}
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
            <Text style={styles.label}>VISIBILITY</Text>
            <Host colorScheme="dark" matchContents={{ vertical: true }} style={styles.segmentWider}>
              <Picker
                selection={visibility}
                onSelectionChange={(v) => setVisibility(parseVisibility(v))}
                modifiers={[pickerStyle("segmented")]}
              >
                {VISIBILITY.map((o) => (
                  <SwiftText key={o.value} modifiers={[tag(o.value)]}>
                    {o.label}
                  </SwiftText>
                ))}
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
            <Text style={styles.plan}>{planText(plan)}</Text>
            <Text style={styles.how}>{weatherText(wind, turbulence, false)}</Text>
          </View>

          {wide && <View style={styles.spacer} />}
          <GlassButton
            scheme="dark"
            onPress={() => onStart(choices)}
            tint={C.accent}
            radius={26}
            style={styles.start}
            accessibilityLabel="Start approach"
          >
            <SymbolView name="airplane" size={18} tintColor={C.text} weight="semibold" />
            <Text style={styles.startText}>Start approach</Text>
          </GlassButton>
          <View style={styles.footer}>
            <Pressable onPress={() => onQuickSetup(choices)} hitSlop={8} accessibilityRole="button" style={styles.quickLink}>
              <SymbolView name="bolt.fill" size={14} tintColor={C.accent} />
              <Text style={styles.quickText}>Quick setup</Text>
            </Pressable>
            <Text style={styles.code}>code {CODE_VERSION}</Text>
          </View>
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
  // Tight, so the map has the height.
  panel: {
    padding: 14,
    gap: 8,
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
  segmentWider: {
    width: 250, // four settings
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
    fontSize: 11,
    letterSpacing: -0.2, // one line on an iPhone
  },
  start: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startText: {
    ...TYPE.button,
    color: C.text,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quickLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  quickText: {
    ...TYPE.subtitle,
    color: C.accent,
  },
  code: {
    color: C.secondary,
    opacity: 0.6,
    fontFamily: PFD_FONT,
    fontSize: 10,
  },
});
