// The E/WD of the engine failure practice, beside the PFD: the two engines
// (N1 on the flight game's dials, then EGT, N2, fuel flow, oil and
// vibration, so damage can be told from a flameout), the slats/flaps and
// the gear, and the ECAM's lines as they are worked, the current one
// marked. In the aircraft's colours; what it says is display.ts's.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Dial } from "@/components/flightgame/Ecam";
import { sameProps } from "@/components/flightgame/pfd/prims";
import { alpha, COLORS as C, PFD_FONT, PFD_FONT_BOLD } from "@/components/flightgame/theme";
import { EGT_RED_C, OIL_RED_PSI, VIB_ADVISORY, type Indications } from "@/sim/efato/engines";
import type { Side } from "@/sim/efato/technique";

import { ecamText, type EcamPage, type RowTone } from "./display";

export type EwdData = {
  engines: Record<Side, Indications>;
  tlaN1: number; // the N1 the levers ask for, the white circle
  flaps: string; // "2", "1", "0"
  flapsMoving: boolean;
  gear: "DN" | "UP" | "MOVING";
  page: EcamPage;
  flashOn: boolean;
};

const TONE: Record<RowTone, string> = {
  RED: C.red,
  AMBER: C.amber,
  ACTION: C.cyan,
  COND: C.white,
  HEAD: C.white,
  NOTE: C.green,
  INOP: C.amber,
};
const PAD = 5;
// A character of B612 Mono, allowing for glyphs rounded up to whole pixels
// (as Ecam.tsx's textWidth).
const charW = (font: number) => 0.62 * font + 0.4;

type Read = { key: string; label: string; of: (i: Indications) => string; colour: (i: Indications) => string; pulses?: (i: Indications) => boolean };
const READS: readonly Read[] = [
  { key: "egt", label: "EGT °C", of: (i) => i.egtC.toFixed(0), colour: (i) => (i.egtC > EGT_RED_C ? C.red : C.green) },
  { key: "n2", label: "N2 %", of: (i) => i.n2.toFixed(1), colour: () => C.green },
  { key: "ff", label: "FF KG/H", of: (i) => (Math.round(i.ff / 20) * 20).toFixed(0), colour: () => C.green },
  { key: "oil", label: "OIL PSI", of: (i) => i.oilPsi.toFixed(0), colour: (i) => (i.oilPsi < OIL_RED_PSI ? C.red : C.green) },
  { key: "vib", label: "VIB N1", of: (i) => i.vib.toFixed(1), colour: () => C.green, pulses: (i) => i.vib > VIB_ADVISORY },
];

function EngineDisplay({ width, height, data }: { width: number; height: number; data: EwdData }) {
  const scale = Math.max(1, Math.min(1.75, Math.min(width / 150, height / 220)));
  const font = 9.5 * scale;
  const lineH = Math.round(font * 1.3);
  const dialW = Math.min((width - 2 * PAD) / 2, 78 * scale);
  // The dial's own height (Ecam.tsx's Dial).
  const r = dialW * 0.38;
  const dialH = r + 4 + r * 0.12 + Math.max(8, Math.min(11, r * 0.5)) * 1.32 + 2;
  const inside = width - 2 * PAD;
  const readsH = (READS.length + 1) * lineH;
  const room = height - 2 * PAD - dialH - readsH - 7;
  const asap = data.page.landAsap !== null;
  const { shown, more } = ecamText(data.page.rows, Math.floor((inside - 5) / charW(font)), room / lineH - (asap ? 1 : 0));
  const text = { fontSize: font, lineHeight: lineH };
  const gearColour = data.gear === "MOVING" ? C.amber : data.gear === "DN" ? C.green : C.white;
  return (
    <View style={[styles.display, { width, height, padding: PAD }]}>
      <View style={[styles.dials, { height: dialH }]}>
        <Dial w={dialW} n1={round1(data.engines.L.n1)} tla={data.tlaN1} reverser={0} />
        <Dial w={dialW} n1={round1(data.engines.R.n1)} tla={data.tlaN1} reverser={0} />
      </View>
      {READS.map((read) => (
        <View key={read.key} style={[styles.read, { height: lineH }]}>
          {(["L", "R"] as const).map((side) => {
            const i = data.engines[side];
            const dim = read.pulses?.(i) === true && !data.flashOn;
            return (
              <Text key={side} style={[styles.value, side === "L" ? styles.left : styles.right, text, { color: read.colour(i) }, dim && styles.dim]} numberOfLines={1}>
                {read.of(i)}
              </Text>
            );
          })}
          <Text style={[styles.label, { fontSize: font * 0.84, lineHeight: lineH }]} numberOfLines={1}>
            {read.label}
          </Text>
        </View>
      ))}
      <View style={[styles.read, { height: lineH }]}>
        <Text style={[styles.text, text, { color: data.flapsMoving ? C.cyan : data.flaps === "0" ? C.white : C.green }]}>{`FLAP ${data.flaps}`}</Text>
        <Text style={[styles.text, text, { color: gearColour }]}>{`L/G ${data.gear === "MOVING" ? "--" : data.gear}`}</Text>
      </View>
      <View style={styles.rule} />
      <View style={styles.lines} accessibilityLiveRegion="polite">
        {shown.map((l) => (
          <View key={l.key} style={[styles.line, l.now && styles.now]}>
            <Text style={[styles.text, text, { color: TONE[l.tone] }, (l.tone === "RED" || l.tone === "AMBER") && styles.title]} numberOfLines={1}>
              {l.text}
            </Text>
          </View>
        ))}
      </View>
      {more && <Text style={[styles.text, styles.more, text]}>▼</Text>}
      {asap && (
        <Text style={[styles.text, styles.asap, text, { color: data.page.landAsap === "RED" ? C.red : C.amber }]} numberOfLines={1}>
          LAND ASAP
        </Text>
      )}
    </View>
  );
}

const round1 = (v: number) => Math.round(v * 10) / 10;

const styles = StyleSheet.create({
  display: {
    backgroundColor: C.black,
    borderRadius: 8,
    overflow: "hidden",
  },
  // A stopped engine's needle points below its dial: cut there, off the EGT.
  dials: {
    flexDirection: "row",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  read: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  value: {
    fontFamily: PFD_FONT_BOLD,
    minWidth: 34,
  },
  left: { textAlign: "left" },
  right: { textAlign: "right" },
  dim: { opacity: 0.35 },
  label: {
    position: "absolute",
    left: 0,
    right: 0,
    color: C.white,
    fontFamily: PFD_FONT,
    textAlign: "center",
  },
  text: {
    fontFamily: PFD_FONT,
  },
  title: {
    fontFamily: PFD_FONT_BOLD,
    textDecorationLine: "underline",
  },
  rule: {
    height: 1,
    marginVertical: 3,
    backgroundColor: C.line,
  },
  lines: {
    flex: 1,
    overflow: "hidden",
  },
  line: {
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
    paddingLeft: 2,
  },
  now: {
    borderLeftColor: C.cyan,
    backgroundColor: alpha(C.cyan, 0.16),
  },
  // The lines go on: at the foot, left of LAND ASAP.
  more: {
    position: "absolute",
    left: "38%",
    bottom: PAD,
    color: C.green,
  },
  asap: {
    position: "absolute",
    right: PAD,
    bottom: PAD,
    fontFamily: PFD_FONT_BOLD,
  },
});

// Memoised: redrawn only when a figure on it changes.
export default React.memo(EngineDisplay, sameProps);
