import React, { useEffect, useMemo, useState } from "react";
import { type LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import PFD from "@/components/flightgame/pfd/PFD";
import { pfdData } from "@/components/flightgame/pfd/pfdData";
import { COLORS, INK, MONO } from "@/components/flightgame/theme";
import { step } from "@/sim/aircraft/integrator";
import type { AircraftState } from "@/sim/aircraft/state";
import { SimClock, type Tick } from "@/sim/core/clock";
import { EventLog } from "@/sim/core/events";
import { SimStore } from "@/sim/core/store";
import type { ScenarioEvent } from "@/sim/headless/runner";
import { SCENARIOS } from "@/sim/headless/scenarios";

import { useSimLoop } from "./useSimLoop";
import { useSimStore } from "./useSimStore";

// Until the A320 session has content, the session page runs the A350 demo
// scenario through the same clock, store and event log the session will use.
const SCENARIO = SCENARIOS["a350-ils-hands-off"];
const SPEEDS = [1, 2, 4, 8];

type Frame = { s: AircraftState; t: number; paused: boolean; speed: number };

function createSession() {
  const clock = new SimClock();
  const log = new EventLog<ScenarioEvent>();
  let s = SCENARIO.initial();
  const store = new SimStore<Frame>({ s, t: 0, paused: false, speed: 1 });

  const tick: Tick = (dt, t) => {
    s = step(SCENARIO.profile, s, SCENARIO.pilot(t, s), dt);
    const now = t + dt;
    SCENARIO.observe?.(now, s, (type, data) => log.emit({ t: now, type, ...(data ? { data } : {}) }));
    if (now >= SCENARIO.durationS) clock.pause();
  };
  const publish = () => store.publish({ s, t: clock.simTime, paused: clock.paused, speed: clock.speed });
  const restart = () => {
    s = SCENARIO.initial();
    clock.seek(0);
    clock.resume();
    log.truncateAfter(-1);
    publish();
    store.flush();
  };
  return { clock, log, store, tick, publish, restart };
}

type Session = ReturnType<typeof createSession>;

const mmss = (t: number) =>
  `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

function TransportBar({ session }: { session: Session }) {
  const frame = useSimStore(session.store, 10);
  const { clock } = session;
  return (
    <View style={styles.transport}>
      <Text style={styles.clock}>{mmss(frame.t)}</Text>
      <Pressable
        style={styles.button}
        onPress={() => {
          if (clock.paused) clock.resume();
          else clock.pause();
          session.publish();
        }}
      >
        <Text style={styles.buttonText}>{frame.paused ? "▶ Play" : "❚❚ Pause"}</Text>
      </Pressable>
      {SPEEDS.map((x) => (
        <Pressable
          key={x}
          style={[styles.button, frame.speed === x && styles.buttonActive]}
          onPress={() => {
            clock.speed = x;
            session.publish();
          }}
        >
          <Text style={[styles.buttonText, frame.speed === x && styles.buttonTextActive]}>{x}×</Text>
        </Pressable>
      ))}
      <Pressable style={styles.button} onPress={session.restart}>
        <Text style={styles.buttonText}>⟲ Restart</Text>
      </Pressable>
    </View>
  );
}

function PfdPanel({ session }: { session: Session }) {
  const frame = useSimStore(session.store, 30);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const data = useMemo(() => pfdData(SCENARIO.profile, frame.s), [frame]);
  // Keep the instrument square-ish, as in the cockpit.
  const side = Math.min(size.w, size.h);
  return (
    <View style={styles.pfdArea} onLayout={onLayout}>
      {side > 0 && <PFD width={side} height={side} data={data} />}
    </View>
  );
}

function EventList({ session }: { session: Session }) {
  // The log as it is now; the loop starts after this subscribes (the
  // parent's effect runs after its children's), so nothing is missed.
  const [events, setEvents] = useState<readonly ScenarioEvent[]>(() => [...session.log.events]);
  useEffect(() => {
    const offLog = session.log.subscribe(() => setEvents([...session.log.events]));
    // A restart truncates the log without emitting: refresh on store flushes too.
    const offStore = session.store.subscribe(() => setEvents([...session.log.events]), 2);
    return () => {
      offLog();
      offStore();
    };
  }, [session]);
  return (
    <ScrollView style={styles.events} contentContainerStyle={styles.eventsContent}>
      <Text style={styles.panelTitle}>Events</Text>
      {events.length === 0 && <Text style={styles.muted}>None yet</Text>}
      {events.map((e, k) => (
        <Text key={k} style={styles.event}>
          <Text style={styles.eventTime}>{mmss(e.t)} </Text>
          {e.type}
          {e.data ? ` ${Object.entries(e.data).map(([key, v]) => `${key} ${v}`).join(", ")}` : ""}
        </Text>
      ))}
    </ScrollView>
  );
}

export default function SessionScreen() {
  const router = useRouter();
  const [session] = useState(createSession);
  useSimLoop(session.clock, session.tick, session.publish);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>A320 training session · EGKK → EGSS</Text>
          <Text style={styles.subtitle}>
            In development. Simulation core preview: {SCENARIO.title}.
          </Text>
        </View>
        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>✕ Close</Text>
        </Pressable>
      </View>
      <TransportBar session={session} />
      <View style={styles.body}>
        <PfdPanel session={session} />
        <EventList session={session} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: INK.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  headerText: { flex: 1 },
  title: { color: INK.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.3 },
  subtitle: { color: INK.text2, fontSize: 15, marginTop: 2 },
  transport: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  clock: { color: COLORS.green, fontFamily: MONO, fontSize: 20, marginRight: 8 },
  button: {
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: INK.raised,
  },
  buttonActive: { backgroundColor: INK.button },
  buttonText: { color: INK.text, fontSize: 16, fontWeight: "500" },
  buttonTextActive: { color: INK.onButton, fontWeight: "600" },
  body: { flex: 1, flexDirection: "row", gap: 12, padding: 16, paddingTop: 0 },
  pfdArea: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 300 },
  events: {
    width: 280,
    flexGrow: 0, // a ScrollView grows by default on web
    flexShrink: 0,
    backgroundColor: INK.card,
    borderRadius: INK.cardRadius,
  },
  eventsContent: { padding: 20, gap: 6 },
  panelTitle: { color: INK.text, fontSize: 17, fontWeight: "600", marginBottom: 4 },
  muted: { color: INK.text2, fontSize: 15 },
  event: { color: INK.text, fontSize: 13, fontFamily: MONO },
  eventTime: { color: INK.text2 },
});
