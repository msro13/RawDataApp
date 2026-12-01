// Setup (decided 13 Nov 2026, the user; it replaces the quick setup and the
// approach setup screen): a modal sheet in three steps, each on its own
// page sliding in turn.
//   1. The approach: the distance on final (2–15 NM) and the intercept angle
//      (straight in to 90°) on sliders, and the side; the navigation
//      display above draws the route as they move.
//   2. The wind: direction, speed and gusts, each a slider; the display
//      shows the wind's arrow and the drift, and the components and the
//      A320's limits are spelled out.
//   3. The turbulence and the ceiling (the visibility follows it), with the
//      view from the windshield as the cloud breaks.
// Dark (HOME); every step is kept for the next approach. Since 1 Dec 2026
// (the design critique's batch C, finding 6): the title and the preview
// (the display, or the view) stay put above the controls, which scroll
// under them; the wind's warnings come under the sliders, so a slider
// never moves under the finger; the display's wind is said to be the
// start's, at its altitude; the last step sums the approach up over Start.
import React, { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import type { PfdLive, PfdLiveValue } from "@/components/flightgame/pfd/live";
import OutsideView from "@/components/flightgame/outside/OutsideView";
import { alpha, COLORS, HOME, SPACING } from "@/components/flightgame/theme";
import { Segmented } from "@/components/tester/Choice";
import Slider from "@/components/ui/Slider";
import { GAME_GA_ACC_FT, GAME_GA_ALT_FT, gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT } from "@/sim/units";
import { GAME_ILS } from "@/sim/world/runways";
import { windComponents, windText, type Turbulence } from "@/sim/world/wind";

import { ANGLE_STEP, clampWind, DIST_MAX, DIST_MIN, type SetupChoices } from "./choices";
import { GS_INTERCEPT_NM, planText, RUNWAY_COURSE_DEG, RUNWAY_ID, weatherText, whereShort, whereText } from "./describe";
import NavDisplay from "./NavDisplay";
import {
  ceilingName,
  ceilingText,
  ceilingWeather,
  CEILINGS,
  CROSSWIND_DEMO_KT,
  TAILWIND_LIMIT_KT,
  TURBULENCE,
  WIND_LIMITS,
  windSummary,
} from "./weather";

const ND_ZOOM = 1.25;
// The pinned preview's most, of the window's height.
const PREVIEW_SHARE = 0.25;

// The last step's one line over Start: where, the weather, the cloud, and
// the go-around's altitudes (the FMS's: GAME_GA_ALT_FT, GAME_GA_ACC_FT).
function recapText(c: SetupChoices): string {
  const cloud = c.ceilingFt === null ? "no ceiling" : `ceiling ${c.ceilingFt.toLocaleString("en-GB")} ft`;
  const ga = `Go-around ${GAME_GA_ALT_FT.toLocaleString("en-GB")} ft, ACC ${GAME_GA_ACC_FT.toLocaleString("en-GB")} ft`;
  return `${whereShort(c)} · ${weatherText(c.wind, c.turbulence)} · ${cloud}\n${ga}${c.surprise ? " · surprise failure" : ""}`;
}
const STEPS = ["Approach", "Wind", "Conditions"] as const;

type Props = {
  choices: SetupChoices;
  onChange: (patch: Partial<SetupChoices>) => void;
  onStep: () => void; // a step was finished: keep the choices
  onStart: () => void;
  onClose: () => void;
};

export default function SetupSheet({ choices, onChange, onStep, onStart, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [forward, setForward] = useState(true);
  const go = (to: number) => {
    setForward(to > step);
    onStep();
    setStep(to);
  };
  // An iOS sheet starts below the status bar; elsewhere the page is the
  // whole screen.
  const top = Platform.OS === "ios" ? SPACING.md : insets.top + SPACING.sm;

  const { start, plan } = useStart(choices);
  // The preview stays above the controls: no taller than a share of the
  // window, so the controls keep room to scroll under it.
  const previewMaxH = Math.round(window.height * PREVIEW_SHARE);
  const preview =
    step === 2 ? <BreakOutPreview ceilingFt={choices.ceilingFt} maxH={previewMaxH} /> : <NdPreview start={start} plan={plan} maxH={previewMaxH} />;
  const page =
    step === 0 ? (
      <ApproachStep c={choices} onChange={onChange} />
    ) : step === 1 ? (
      <WindStep c={choices} onChange={onChange} />
    ) : (
      <ConditionsStep c={choices} onChange={onChange} />
    );
  const last = step === STEPS.length - 1;

  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <View style={styles.bar}>
        <Pressable
          onPress={step === 0 ? onClose : () => go(step - 1)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={step === 0 ? "Close" : "Back"}
          style={styles.barButton}
        >
          <MaterialIcons name={step === 0 ? "close" : "chevron-left"} size={step === 0 ? 26 : 32} color={HOME.text} />
        </Pressable>
        <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <View key={s} style={[styles.dot, i <= step && styles.dotOn]} />
          ))}
        </View>
        <View style={styles.barButton} />
      </View>
      <Animated.View key={`head${step}`} entering={(forward ? FadeInRight : FadeInLeft).duration(220)} style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          {STEPS[step]}
        </Text>
        {preview}
      </Animated.View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={(forward ? FadeInRight : FadeInLeft).duration(220)} style={styles.page}>
          {page}
        </Animated.View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, SPACING.lg) }]}>
        {last && (
          <Text style={styles.recap} numberOfLines={2}>
            {recapText(choices)}
          </Text>
        )}
        <Pressable
          onPress={last ? onStart : () => go(step + 1)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>{last ? "Start approach" : `Next: ${STEPS[step + 1]}`}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ---- The steps ----

type StepProps = { c: SetupChoices; onChange: (patch: Partial<SetupChoices>) => void };

function ApproachStep({ c, onChange }: StepProps) {
  const { plan } = useStart(c);
  return (
    <>
      <Text style={styles.lead}>Where you start on the ILS {RUNWAY_ID}, and how you join its localizer.</Text>
      <Text style={styles.plan}>
        {whereText(c, plan)}
        {"\n"}
        {planText(plan)}
      </Text>
      <Field label="DISTANCE ON FINAL" value={`${c.dist} NM`}>
        <Slider value={c.dist} min={DIST_MIN} max={DIST_MAX} step={1} onChange={(dist) => onChange({ dist })} label="Distance on final" valueText={`${c.dist} nautical miles`} />
      </Field>
      <Field label="INTERCEPT" value={c.angle === 0 ? "Straight in" : `${c.angle}°`}>
        <Slider
          value={c.angle}
          min={0}
          max={90}
          step={ANGLE_STEP}
          onChange={(angle) => onChange({ angle })}
          label="Intercept angle"
          valueText={c.angle === 0 ? "Straight in" : `${c.angle} degrees`}
        />
      </Field>
      <Field label="JOIN FROM" value={c.angle === 0 ? "Straight in" : c.side === "L" ? "Left" : "Right"}>
        {c.angle === 0 ? (
          <Text style={styles.note}>Straight in: already on the localizer, no side to choose.</Text>
        ) : (
          <Segmented<GameStart["side"]> value={c.side} options={["L", "R"]} label="Join from" onChange={(side) => onChange({ side })} labelOf={(s) => (s === "L" ? "Left" : "Right")} />
        )}
      </Field>
    </>
  );
}

function WindStep({ c, onChange }: StepProps) {
  const w = c.wind;
  const gust = w.gustKt !== undefined ? w.gustKt - w.speedKt : 0;
  const set = (patch: { fromDeg?: number; speedKt?: number; gust?: number }) => {
    const speedKt = patch.speedKt ?? w.speedKt;
    const g = patch.gust ?? gust;
    onChange({ wind: clampWind({ fromDeg: patch.fromDeg ?? w.fromDeg, speedKt, gustKt: g > 0 ? speedKt + g : undefined }) });
  };
  const { plan } = useStart(c);

  // The A320's limits, with the gusts.
  const steady = windComponents(w.fromDeg, w.speedKt, RUNWAY_COURSE_DEG);
  const peak = windComponents(w.fromDeg, w.gustKt ?? w.speedKt, RUNWAY_COURSE_DEG);
  const warnings: string[] = [];
  if (-steady.headKt > TAILWIND_LIMIT_KT) warnings.push(`Tailwind ${Math.round(-steady.headKt)} kt: above the A320's ${TAILWIND_LIMIT_KT} kt landing limit`);
  if (Math.abs(peak.crossKt) > CROSSWIND_DEMO_KT) warnings.push(`Crosswind ${Math.round(Math.abs(peak.crossKt))} kt: above the ${CROSSWIND_DEMO_KT} kt demonstrated`);

  return (
    <>
      <Text style={styles.lead}>The tower’s wind for runway {RUNWAY_ID}. It grows with height and gusts along its direction.</Text>
      <View style={styles.windLine}>
        <Text style={styles.atis}>{w.speedKt > 0 ? windText(w) : "CALM"}</Text>
        <Text style={styles.summary}>{windSummary(w, RUNWAY_COURSE_DEG)}</Text>
        {w.speedKt > 0 && (
          <Text style={styles.note}>
            The display’s {String(Math.round(plan.windFromDeg) % 360 || 360).padStart(3, "0")}/{Math.round(plan.windKt)} is the wind at the start’s{" "}
            {plan.altFt.toLocaleString("en-GB")} ft.
          </Text>
        )}
      </View>
      <Field label="DIRECTION" value={`${String(w.fromDeg).padStart(3, "0")}°`}>
        <Slider value={w.fromDeg} min={WIND_LIMITS.dirStep} max={360} step={WIND_LIMITS.dirStep} onChange={(fromDeg) => set({ fromDeg })} label="Wind direction" valueText={`from ${w.fromDeg} degrees`} />
      </Field>
      <Field label="SPEED" value={w.speedKt === 0 ? "Calm" : `${w.speedKt} kt`}>
        <Slider value={w.speedKt} min={0} max={WIND_LIMITS.maxKt} step={1} onChange={(speedKt) => set({ speedKt })} label="Wind speed" valueText={`${w.speedKt} knots`} />
      </Field>
      <Field label="GUSTS" value={gust === 0 || w.speedKt === 0 ? "None" : `+${gust} kt · G${w.speedKt + gust}`}>
        <Slider value={gust} min={0} max={WIND_LIMITS.maxGustKt} step={1} onChange={(g) => set({ gust: g })} label="Gusts above the wind" valueText={`${gust} knots above the wind`} />
      </Field>
      {/* Under the sliders, so none moves as a warning comes or goes. */}
      {warnings.map((t) => (
        <View key={t} style={styles.warning}>
          <MaterialIcons name="warning-amber" size={18} color={HOME.orange} />
          <Text style={styles.warningText}>{t}</Text>
        </View>
      ))}
    </>
  );
}

function ConditionsStep({ c, onChange }: StepProps) {
  const index = Math.max(0, CEILINGS.indexOf(c.ceilingFt));
  return (
    <>
      <Text style={styles.lead}>How rough the air is, and where the cloud breaks.</Text>
      <Field label="TURBULENCE" value={TURBULENCE.find((t) => t.value === c.turbulence)?.label ?? ""}>
        <Segmented<Turbulence>
          value={c.turbulence}
          options={TURBULENCE.map((t) => t.value)}
          label="Turbulence"
          onChange={(turbulence) => onChange({ turbulence })}
          labelOf={(v) => TURBULENCE.find((t) => t.value === v)?.label ?? v}
        />
      </Field>
      <Field label="CEILING" value={c.ceilingFt === null ? "None" : `${c.ceilingFt.toLocaleString("en-GB")} ft`}>
        <Slider
          value={index}
          min={0}
          max={CEILINGS.length - 1}
          step={1}
          onChange={(i) => onChange({ ceilingFt: CEILINGS[i] })}
          label="Ceiling"
          valueText={ceilingText(c.ceilingFt)}
        />
        <Text style={styles.note}>
          {ceilingText(c.ceilingFt)} · {ceilingName(c.ceilingFt)}
        </Text>
      </Field>
      <Field label="SURPRISE FAILURE" value={c.surprise ? "On" : "Off"}>
        <Segmented<"off" | "on">
          value={c.surprise ? "on" : "off"}
          options={["off", "on"]}
          label="Surprise failure"
          onChange={(v) => onChange({ surprise: v === "on" })}
          labelOf={(v) => (v === "on" ? "On" : "Off")}
        />
        <Text style={styles.note}>
          {c.surprise
            ? "A windshear may come on the approach, or nothing: act from memory. Debriefed at the end."
            : "A normal approach."}
        </Text>
      </Field>
    </>
  );
}

// ---- Pieces ----

// The game's start and its plan for the choices.
function useStart(c: SetupChoices) {
  const { dist, angle, side, wind, turbulence } = c;
  return useMemo(() => {
    const start: GameStart = { distNm: dist, angleDeg: angle, side, wind: { ...wind, turbulence } };
    return { start, plan: gameStartPlan(start) };
  }, [dist, angle, side, wind, turbulence]);
}

function Field({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
      {children}
    </View>
  );
}

// The navigation display, as wide as the sheet.
function NdPreview({ start, plan, maxH }: { start: GameStart; plan: ReturnType<typeof gameStartPlan>; maxH: number }) {
  const [w, setW] = useState(0);
  const h = Math.round(Math.min(w * 0.78, 340, maxH));
  return (
    <View style={styles.bezel} onLayout={(e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width) - 2 * BEZEL)}>
      <View style={{ height: h, width: w }}>
        {w > 0 && <NavDisplay width={w} height={h} start={start} plan={plan} runwayId={RUNWAY_ID} gsInterceptNm={GS_INTERCEPT_NM} zoom={ND_ZOOM} />}
      </View>
    </View>
  );
}

// The view from the windshield at the cloud's base (or at 600 ft in clear
// air), on the glideslope, lined up with the runway.
function BreakOutPreview({ ceilingFt, maxH }: { ceilingFt: number | null; maxH: number }) {
  const [w, setW] = useState(0);
  const h = Math.round(Math.min(w * 0.5, maxH));
  // At the ceiling the aircraft is out of the cloud (outside/scene.ts): the
  // view there is what the tester will see as it breaks.
  const heightFt = ceilingFt ?? 600;
  const live = useMemo(() => {
    const ils = GAME_ILS;
    const d = (heightFt / M_TO_FT - ils.tch_m) / Math.tan((ils.glidePathDeg * Math.PI) / 180);
    const pose = {
      northM: ils.thresholdX_m - d * Math.cos(ils.runwayCourseRad),
      eastM: ils.thresholdY_m - d * Math.sin(ils.runwayCourseRad),
      altFt: heightFt + ils.thresholdElevation_m * M_TO_FT, // an altitude, as the PFD's
      headingDeg: RUNWAY_COURSE_DEG,
      pitchDeg: 2.5,
      bankDeg: 0,
    } as unknown as PfdLive;
    return { get: () => pose } as unknown as PfdLiveValue;
  }, [heightFt]);
  const weather = useMemo(() => ceilingWeather(ceilingFt), [ceilingFt]);
  return (
    <View style={styles.bezel} onLayout={(e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width) - 2 * BEZEL)}>
      <View style={[styles.window, { width: w, height: h }]}>
        {w > 0 && <OutsideView width={w} height={h} live={live} weather={weather} />}
      </View>
      <Text style={styles.caption}>
        {ceilingFt === null ? "At 600 ft on the glideslope" : `At ${heightFt.toLocaleString("en-GB")} ft, as the cloud breaks`}
      </Text>
    </View>
  );
}

const BEZEL = 6;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOME.sheet,
  },
  bar: {
    height: 44,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  barButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: HOME.field,
  },
  dotOn: {
    backgroundColor: HOME.accent,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: SPACING.xl,
  },
  page: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    gap: SPACING.md,
  },
  title: {
    color: HOME.text,
    fontSize: 32,
    fontWeight: "700",
    marginTop: SPACING.sm,
  },
  lead: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginTop: -SPACING.xs,
  },
  plan: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 19,
  },
  bezel: {
    padding: BEZEL,
    borderRadius: 18,
    borderCurve: "continuous",
    backgroundColor: COLORS.black,
    borderWidth: 1,
    borderColor: HOME.edge,
    overflow: "hidden",
  },
  window: {
    borderRadius: 12,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: COLORS.black,
  },
  caption: {
    color: HOME.text3,
    fontSize: 12,
    textAlign: "center",
    marginTop: SPACING.xs,
  },
  field: {
    gap: SPACING.xs,
    padding: SPACING.lg,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  fieldHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  label: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.6,
  },
  value: {
    color: HOME.text,
    fontSize: 20,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  note: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
  },
  windLine: {
    gap: 2,
  },
  atis: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
  },
  summary: {
    color: HOME.text2,
    fontSize: 15,
  },
  warning: {
    flexDirection: "row",
    gap: SPACING.sm,
    alignItems: "center",
    padding: SPACING.md,
    borderRadius: 12,
    backgroundColor: alpha(HOME.orange, 0.12),
  },
  warningText: {
    flex: 1,
    color: HOME.orange,
    fontSize: 14,
  },
  head: {
    paddingHorizontal: 20,
    gap: SPACING.md,
    paddingBottom: SPACING.md,
  },
  recap: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: SPACING.sm,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
    backgroundColor: HOME.sheet,
  },
  button: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    minHeight: 56,
    borderRadius: 28,
    borderCurve: "continuous",
    backgroundColor: HOME.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: {
    backgroundColor: HOME.accentPressed,
  },
  buttonText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "700",
  },
});
