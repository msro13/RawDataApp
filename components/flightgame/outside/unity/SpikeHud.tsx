// The windshield spike's readout, over the windshield under the game's bar:
// the switch between the Three.js view and Unity's two scenes, and for each
// view tried its frame rate, its longest frame, the JS thread's frame rate
// and the app's memory, now and at most (the physical footprint iOS ends an
// app on, modules/ftb-probe), and the phone's heat and Low Power Mode, which
// can each hold a view to 30 frames a second. Shown only in a build with
// Unity in it.
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { COLORS, MONO, RADIUS, SPACING, TYPE, UI } from "@/components/flightgame/theme";
import { availableMB, footprintMB, lowPowerMode, thermalState } from "@/modules/ftb-probe";

import { unity } from "./native";
import { heatName, MODES, resetRows, sample, setWindshieldMode, useSpike } from "./spike";

export const spikeAvailable = unity !== null;

const mb = (n: number) => (n < 0 ? "–" : `${Math.round(n)}`);

export default function SpikeHud({ top }: { top: number }) {
  const { mode, rows, problem } = useSpike();
  const [open, setOpen] = useState(true);
  const [left, setLeft] = useState(-1);
  const [phone, setPhone] = useState({ heat: -1, lowPower: null as boolean | null });

  // Once a second: the memory and the JS thread's frames.
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let start = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      frames++;
      const now = performance.now();
      if (now - start < 1000) return;
      const heat = thermalState();
      const lowPower = lowPowerMode();
      sample(footprintMB(), (frames * 1000) / (now - start), heat, lowPower === true);
      setLeft(availableMB());
      setPhone((p) => (p.heat === heat && p.lowPower === lowPower ? p : { heat, lowPower }));
      frames = 0;
      start = now;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <View style={[styles.panel, { top }]}>
      <View style={styles.switch}>
        {MODES.map((m) => (
          <Pressable
            key={m.mode}
            onPress={() => setWindshieldMode(m.mode)}
            style={[styles.segment, m.mode === mode && styles.segmentOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: m.mode === mode }}
          >
            <Text style={[styles.segmentText, m.mode === mode && styles.segmentTextOn]}>{m.label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setOpen((o) => !o)} style={styles.segment} accessibilityRole="button">
          <Text style={styles.segmentText}>{open ? "Hide" : "Figures"}</Text>
        </Pressable>
      </View>
      {open && (
        <View style={styles.table}>
          {MODES.map(({ mode: m, label }) => {
            const r = rows[m];
            return (
              <View key={m} style={styles.row}>
                <Text style={[styles.cell, styles.name, m === mode && styles.live]}>{label}</Text>
                <Text style={styles.cell}>
                  {r
                    ? `${r.fps.toFixed(0)} fps · worst ${r.worstMs.toFixed(0)} ms · JS ${r.jsFps.toFixed(0)} · ${mb(r.memMB)} MB (max ${mb(r.peakMB)})` +
                      (r.heat > 0 ? ` · ${heatName(r.heat)}` : "") +
                      (r.lowPower ? " · Low Power" : "")
                    : "not tried"}
                </Text>
                {r?.detail ? <Text style={[styles.cell, styles.detail]}>{r.detail}</Text> : null}
              </View>
            );
          })}
          {problem ? <Text style={[styles.cell, styles.problem]}>{`Unity: ${problem}`}</Text> : null}
          <View style={styles.foot}>
            <Text style={[styles.cell, styles.detail, styles.footText]}>
              {`Heat ${heatName(phone.heat)} · Low Power ${phone.lowPower === null ? "unknown" : phone.lowPower ? "on" : "off"} · ${mb(left)} MB left before iOS ends the app`}
            </Text>
            <Pressable onPress={resetRows} accessibilityRole="button">
              <Text style={styles.reset}>Reset</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    left: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: UI.barGlass,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    gap: SPACING.sm,
  },
  switch: { flexDirection: "row", gap: SPACING.xs, flexWrap: "wrap" },
  segment: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
    backgroundColor: UI.glass,
  },
  segmentOn: { backgroundColor: UI.accent },
  segmentText: { ...TYPE.label, color: UI.text },
  segmentTextOn: { color: UI.onAccent },
  table: { gap: SPACING.xs },
  row: { gap: 2 },
  cell: { fontFamily: MONO, fontSize: TYPE.label.fontSize, color: UI.text },
  name: { color: UI.label },
  live: { color: UI.accent },
  detail: { color: UI.label },
  problem: { color: COLORS.amber },
  foot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: SPACING.sm },
  footText: { flex: 1 },
  reset: { ...TYPE.label, color: UI.accent },
});
