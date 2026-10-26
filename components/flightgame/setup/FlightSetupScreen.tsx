// Before the flight game: where to start the approach. The pilot picks the
// distance on final where the aircraft joins the localizer (2–20 NM) and the
// intercept angle (0°, established, to 90°) with the platform's own pickers,
// the side to join from, the tower's wind and the turbulence; the navigation
// display shows the result. The app opens here; the header's menu button
// leads to the other modules.
import React, { useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";

import NavDisplay from "@/components/flightgame/setup/NavDisplay";
import {
  DEFAULT_TURBULENCE,
  DEFAULT_WIND,
  TURBULENCE,
  WIND_PRESETS,
  windLabel,
  windSummary,
} from "@/components/flightgame/setup/weather";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";
import { windText, type Turbulence } from "@/sim/world/wind";

const DISTANCES = Array.from({ length: 19 }, (_, i) => i + 2); // 2–20 NM
const ANGLES = Array.from({ length: 19 }, (_, i) => i * 5); // 0–90°
const RUNWAY_ID = String(Math.round((defaultILS.runwayCourseRad * 180) / Math.PI / 10)).padStart(2, "0");
// Where the glideslope meets the game's 3,000 ft.
const GS_INTERCEPT_NM =
  ((A320CEO_CFM56.initAltFt / M_TO_FT - defaultILS.tch_m) / Math.tan((defaultILS.glidePathDeg * Math.PI) / 180)) / NM_TO_M;

const C = {
  bg: "#0b0f14",
  card: "#121821",
  edge: "#1f2833",
  label: "#8b98a8",
  text: "#e8edf2",
  accent: "#22b8f0",
};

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

export default function FlightSetupScreen() {
  const router = useRouter();
  const [dist, setDist] = useState(10);
  const [angle, setAngle] = useState(0);
  const [side, setSide] = useState<GameStart["side"]>("R");
  const [windIndex, setWindIndex] = useState(DEFAULT_WIND);
  const [turbulence, setTurbulence] = useState<Turbulence>(DEFAULT_TURBULENCE);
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
      params: { dist: String(dist), angle: String(angle), side, wind: windText(wind), turb: turbulence },
    });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/menu")}
          hitSlop={12}
          style={styles.back}
          accessibilityLabel="Menu"
        >
          <Text style={styles.backText}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Approach setup</Text>
        <Text style={styles.subtitle}>ILS RWY {RUNWAY_ID}</Text>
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
              dropdownIconColor={C.text}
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
              dropdownIconColor={C.text}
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
              dropdownIconColor={C.text}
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
              dropdownIconColor={C.text}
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
          <View style={styles.segment}>
            {(["L", "R"] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.segmentItem, side === s && styles.segmentOn]}
                onPress={() => setSide(s)}
              >
                <Text style={[styles.segmentText, side === s && styles.segmentTextOn]}>
                  {s === "L" ? "Left" : "Right"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={styles.where}>{where}</Text>
        <Text style={styles.how}>{how}</Text>
        <Text style={styles.how}>{weather}</Text>

        <TouchableOpacity style={styles.start} onPress={play} activeOpacity={0.85}>
          <Text style={styles.startText}>Start approach</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 10,
  },
  back: {
    width: 28,
  },
  backText: {
    color: C.text,
    fontSize: 22,
    lineHeight: 26,
  },
  title: {
    color: C.text,
    fontSize: 20,
    fontWeight: "700",
  },
  subtitle: {
    color: C.label,
    fontSize: 13,
    fontWeight: "600",
  },
  chartCard: {
    flex: 1,
    marginHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.edge,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  panel: {
    margin: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.edge,
    backgroundColor: C.card,
    gap: 10,
  },
  pickers: {
    flexDirection: "row",
    gap: 10,
  },
  field: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    color: C.label,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  pickerBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.edge,
    backgroundColor: "#0d131b",
    overflow: "hidden",
  },
  picker: {
    color: C.text,
    backgroundColor: "transparent",
    ...Platform.select({
      ios: { height: 132 },
      android: { height: 50 },
      default: { height: 44, borderWidth: 0, paddingHorizontal: 10, fontSize: 16 },
    }),
  },
  pickerItem: {
    color: C.text,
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
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.edge,
    backgroundColor: "#0d131b",
    padding: 2,
  },
  segmentItem: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 7,
  },
  segmentOn: {
    backgroundColor: C.accent,
  },
  segmentText: {
    color: C.label,
    fontSize: 14,
    fontWeight: "700",
  },
  segmentTextOn: {
    color: "#06121a",
  },
  where: {
    color: C.text,
    fontSize: 14,
    fontWeight: "600",
  },
  how: {
    color: C.label,
    fontSize: 13,
    marginTop: -6,
  },
  start: {
    height: 52,
    borderRadius: 13,
    backgroundColor: C.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  startText: {
    color: "#06121a",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});
