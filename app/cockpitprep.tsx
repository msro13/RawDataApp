import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, AppState, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useRouter } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import PageHead from "@/components/PageHead";
import { DECK_WAIT_MS } from "@/components/flightgame/cockpit/deckReady";
import PrepCanvas from "@/components/flightgame/cockpit/preparation/PrepCanvas";
import { begin, current, indications, select, statusLine, steps, tick, type Flow, type StepId } from "@/components/flightgame/cockpit/preparation/flow";
import { RADIUS, SPACING, TYPE } from "@/components/flightgame/theme";
import { PillButton, RoundButton, TextLink } from "@/components/ui/Buttons";
import { AlwaysDark, lookStyles, useLook } from "@/components/ui/scheme";

export default function CockpitPrep() {
  return <AlwaysDark><SafeAreaProvider><Exercise /></SafeAreaProvider></AlwaysDark>;
}

const cold = begin("practice");
const dom = { scrollEnabled: false, style: StyleSheet.absoluteFill };
const Canvas = React.memo(PrepCanvas);

function Exercise() {
  const { INK } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const wide = width >= 660 && width > height;
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [flow, setFlow] = useState<Flow | null>(null);
  const [paused, setPaused] = useState(false);
  const step = flow && current(flow);
  const watching = flow?.mode === "watch";
  const applied = flow?.applied != null;
  const active = !!step && status === "ready";
  const interactive = active && !paused && !watching && !step.wait && !applied;
  const close = () => router.canGoBack() ? router.back() : router.replace("/train");
  const ready = useCallback(async () => setStatus(s => s === "loading" ? "ready" : s), []);
  const failed = useCallback(async () => setStatus("failed"), []);
  const apply = useCallback(async (id: StepId) => {
    if (interactive) setFlow(f => f ? select(f, id) : f);
  }, [interactive]);
  const { count, test, available, strobe } = indications(flow ?? cold);
  const panel = useMemo(() => ({ count, test, available, strobe }), [count, test, available, strobe]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(failed, DECK_WAIT_MS);
    return () => clearTimeout(timer);
  }, [status, failed]);
  useEffect(() => {
    if (!active || paused) return;
    let then = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(now - then, 250);
      then = now;
      setFlow(f => f && tick(f, dt));
    }, 100);
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active") setPaused(true);
    });
    return () => { clearInterval(timer); sub.remove(); };
  }, [active, paused]);

  const reset = () => { setFlow(null); setPaused(false); };
  return (
    <View style={[styles.page, wide && styles.row]}>
      <PageHead title="A320 cockpit preparation" />
      <View style={styles.cockpit}>
        {status !== "failed" && (
          <Canvas id={step?.id ?? null} panel={panel} interactive={interactive} done={applied && !test}
            reduceMotion={still} onSelect={apply} onReady={ready} onFailed={failed} dom={dom} />
        )}
        {status !== "ready" && (
          <View style={styles.loading}>
            {status === "loading" && <ActivityIndicator color={INK.sky} />}
            <Text style={styles.body}>{status === "loading" ? "Preparing the 3D cockpit" : "The 3D cockpit couldn’t load."}</Text>
            {status === "failed" && <PillButton small title="Try again" onPress={() => { reset(); setStatus("loading"); }} />}
          </View>
        )}
        <RoundButton icon="close" label="Exit cockpit preparation" onPress={close} fill={INK.card}
          style={{ position: "absolute", left: SPACING.lg + insets.left, top: SPACING.md + insets.top }} />
      </View>
      <ScrollView style={wide ? { width: Math.min(width * 0.41, 420), flexGrow: 0 } : styles.footer}
        contentContainerStyle={[styles.guide, { paddingBottom: SPACING.lg + insets.bottom, paddingRight: INK.margin + insets.right },
          wide && { paddingTop: SPACING.lg + insets.top, flexGrow: 1, justifyContent: "center" }]}>
        {step && flow ? (
          <>
            <View style={styles.line}>
              <Text style={styles.label}>{step.section.toUpperCase()}</Text>
              <Text style={styles.counter}>{flow.index + 1} / {steps.length}</Text>
            </View>
            <View style={styles.segments}>
              {steps.map((s, i) => <View key={s.id} style={[styles.segment, i < flow.index && styles.past, i === flow.index && styles.now]} />)}
            </View>
            <View accessibilityLiveRegion="polite" style={styles.instruction}>
              <Text style={styles.title}>{step.title}{!step.wait && `  ·  ${step.setting}`}</Text>
              <Text style={styles.body}>{step.hint}</Text>
            </View>
            <View style={styles.line}>
              <Text style={[styles.status, applied && !paused && !test && styles.success]}>{paused ? "Paused" : statusLine(flow)}</Text>
              <TextLink title="Reset" text="subheadline" onPress={reset} />
            </View>
            {watching || paused || step.wait || applied ? (
              <PillButton small title={paused ? "Resume" : "Pause"} onPress={() => setPaused(!paused)} />
            ) : (
              <PillButton small dark title={step.hold ? `Test ${step.title}` : `Select ${step.title}`}
                disabled={!interactive} onPress={() => void apply(step.id)} />
            )}
          </>
        ) : (
          <>
            <Text style={styles.label}>A320-251N   /   FLYBYWIRE</Text>
            <Text style={styles.title}>{flow ? "Power-up complete" : "Cockpit preparation"}</Text>
            <Text style={styles.body}>{flow
              ? "Both batteries are in AUTO. External power is on, all three IR selectors are in NAV and the APU is supplying bleed air."
              : "Start at the stand with ground power available. Follow the overhead panel from BAT 1 to APU BLEED."}</Text>
            <Text style={styles.note}>Simulator example · Shortened system waits</Text>
            <View style={styles.buttons}>
              <PillButton small icon="play-arrow" title={flow ? "Replay" : "Watch"} accessibilityLabel={flow ? "Replay" : "Watch"} style={styles.button}
                disabled={status !== "ready"} onPress={() => setFlow(begin("watch"))} />
              <PillButton small dark title="Practise" style={styles.button}
                disabled={status !== "ready"} onPress={() => setFlow(begin("practice"))} />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  page: { flex: 1, backgroundColor: INK.bg },
  row: { flexDirection: "row" },
  cockpit: { flex: 1, overflow: "hidden" },
  loading: { ...StyleSheet.absoluteFill, backgroundColor: INK.bg, alignItems: "center", justifyContent: "center", gap: SPACING.lg },
  footer: { flexGrow: 0, maxHeight: "50%" },
  guide: { padding: INK.margin, gap: SPACING.md },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { ...TYPE.label, color: INK.sky },
  counter: { ...TYPE.subtitle, color: INK.text2, fontVariant: ["tabular-nums"] },
  segments: { flexDirection: "row", gap: 3 },
  segment: { flex: 1, height: 4, borderRadius: RADIUS.full, backgroundColor: INK.raised },
  past: { backgroundColor: INK.text },
  now: { backgroundColor: INK.sky },
  title: { ...TYPE.title, color: INK.text },
  instruction: { minHeight: 94 },
  body: { ...TYPE.body, fontWeight: "400", lineHeight: 21, color: INK.text, marginTop: SPACING.xs },
  note: { ...TYPE.detail, color: INK.text2 },
  status: { ...TYPE.body, color: INK.good },
  success: { color: INK.strong },
  buttons: { flexDirection: "row", gap: SPACING.md, marginTop: SPACING.sm },
  button: { flex: 1 },
}));
