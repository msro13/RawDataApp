// The brake controls a LOSS OF BRAKING calls for (decided 8 Dec 2026, the
// user: "brake panel on the ground"), shown after the touchdown in place of
// the levers beside the AUTO BRK pushbuttons: the A/SKID & N/W STRG switch
// (tapped ON or OFF), the BRAKES PRESS triple indicator (the yellow
// accumulator's pressure, and the left and right brakes' in alternate
// braking or from the parking brake, 0 to 4,000 PSI; the normal braking's
// is never shown on it, as in the aircraft: FCOM DSC-32-30) and the PARK
// BRK handle, on while held (the QRH's short and successive applications).
// The pressures come from sim/failures/brakes.ts at the HUD's rate.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { COLORS, PFD_FONT, UI } from "@/components/flightgame/theme";

export type BrakeReadings = { accuPsi: number; leftPsi: number; rightPsi: number };

type Props = {
  width: number;
  height: number;
  readings: BrakeReadings;
  askidOff: boolean;
  onAskid: (off: boolean) => void;
  park: boolean;
  onPark: (on: boolean) => void;
};

const GAP = 6;
const ASKID_H = 50;
const PARK_H = 36;
const FULL_SCALE_PSI = 4000;

export default function BrakePanel({ width, height, readings, askidOff, onAskid, park, onPark }: Props) {
  // Side by side where there is room for it, else one above the other.
  const row = width >= height * 1.8;
  const controlW = row ? Math.min(84, Math.floor((width - 2 * GAP) * 0.27)) : width;
  // One above the other: the switch under its legend, the handle beside
  // its own.
  const askidH = row ? height : ASKID_H;
  const parkH = row ? height : PARK_H;
  const dial = Math.max(40, Math.floor(row ? Math.min(height, width - 2 * controlW - 2 * GAP) : Math.min(width, height - askidH - parkH - 2 * GAP)));
  return (
    <View style={[styles.panel, { width, height, flexDirection: row ? "row" : "column" }]}>
      <Pressable
        onPress={() => onAskid(!askidOff)}
        accessibilityRole="switch"
        accessibilityState={{ checked: !askidOff }}
        accessibilityLabel={`A/SKID and N/W STRG ${askidOff ? "OFF" : "ON"}`}
        style={[styles.control, { width: controlW, height: askidH }]}
      >
        <Text style={styles.legend} numberOfLines={2} adjustsFontSizeToFit>
          {"A/SKID &\nN/W STRG"}
        </Text>
        <View style={[styles.switchRow, { flexDirection: row ? "column" : "row" }]}>
          <Text style={[styles.pos, !askidOff && styles.posOn]}>ON</Text>
          <View style={[styles.slot, row ? styles.slotV : styles.slotH]}>
            <View style={[styles.toggle, row ? (askidOff ? styles.down : styles.up) : askidOff ? styles.right : styles.left]} />
          </View>
          <Text style={[styles.pos, askidOff && styles.posOff]}>OFF</Text>
        </View>
      </Pressable>
      <TripleIndicator size={dial} readings={readings} />
      <Pressable
        onPressIn={() => onPark(true)}
        onPressOut={() => onPark(false)}
        accessibilityRole="button"
        accessibilityLabel="Parking brake: hold to apply"
        style={[styles.control, { width: controlW, height: parkH, flexDirection: row ? "column" : "row" }]}
      >
        <Text style={styles.legend} numberOfLines={1} adjustsFontSizeToFit>
          PARK BRK
        </Text>
        <View style={[styles.handle, park && styles.handleOn]}>
          <Text style={[styles.handleText, park && styles.handleTextOn]}>{park ? "ON" : "HOLD"}</Text>
        </View>
      </Pressable>
    </View>
  );
}

// A needle from (x, y), `len` long, at `deg` from straight up.
function Needle({ x, y, len, deg, color }: { x: number; y: number; len: number; deg: number; color: string }) {
  return (
    <View
      style={{
        position: "absolute",
        left: x - 1,
        top: y - len,
        width: 2.5,
        height: len,
        backgroundColor: color,
        borderRadius: 1,
        transformOrigin: "bottom",
        transform: [{ rotate: `${deg}deg` }],
      }}
    />
  );
}

// A scale from 0 to 4 (×1,000 PSI) round (x, y), `r` out, between `from`
// and `to` degrees from straight up, its numbers just outside it.
function Scale({ x, y, r, from, to, fs }: { x: number; y: number; r: number; from: number; to: number; fs: number }) {
  const marks = [0, 1, 2, 3, 4];
  return (
    <>
      {marks.map((m) => {
        const deg = from + ((to - from) * m) / 4;
        const a = (deg * Math.PI) / 180;
        const lr = r + fs * 0.75;
        return (
          <React.Fragment key={m}>
            <View
              style={{
                position: "absolute",
                left: x - 0.75,
                top: y - r,
                width: 1.5,
                height: r,
                transformOrigin: "bottom",
                transform: [{ rotate: `${deg}deg` }],
              }}
            >
              <View style={styles.tick} />
            </View>
            <Text
              style={[
                styles.scaleText,
                { fontSize: fs, lineHeight: fs * 1.2, left: x + lr * Math.sin(a) - fs, top: y - lr * Math.cos(a) - fs * 0.6, width: 2 * fs },
              ]}
            >
              {m}
            </Text>
          </React.Fragment>
        );
      })}
      <View style={[styles.pivot, { left: x - 2.5, top: y - 2.5 }]} />
    </>
  );
}

// The BRAKES PRESS triple indicator: the accumulator's gauge at the top,
// the left and right brakes' side by side under it, each 0 to 4 (×1,000
// PSI) over 140°.
const SWEEP = 70;
function TripleIndicator({ size, readings }: { size: number; readings: BrakeReadings }) {
  const s = size;
  const deg = (psi: number) => -SWEEP + 2 * SWEEP * Math.min(1, Math.max(0, psi / FULL_SCALE_PSI));
  const fs = Math.max(7, Math.round(s * 0.085));
  const top = { x: s / 2, y: s * 0.44, r: s * 0.24 };
  const left = { x: s * 0.23, y: s * 0.9, r: s * 0.15 };
  const right = { x: s * 0.77, y: s * 0.9, r: s * 0.15 };
  const label = Math.max(6, Math.round(s * 0.07));
  return (
    <View
      style={[styles.dial, { width: s, height: s }]}
      accessible
      accessibilityLabel={`Brakes pressure: accumulator ${Math.round(readings.accuPsi)}, left ${Math.round(readings.leftPsi)}, right ${Math.round(readings.rightPsi)} PSI`}
    >
      <Scale x={top.x} y={top.y} r={top.r} from={-SWEEP} to={SWEEP} fs={fs} />
      <Needle x={top.x} y={top.y} len={top.r * 0.92} deg={deg(readings.accuPsi)} color={COLORS.green} />
      <Text style={[styles.dialText, { fontSize: label, top: top.y + 4 }]}>ACCU PRESS</Text>
      <Text style={[styles.dialText, { fontSize: label, top: top.y + 4 + label * 1.3 }]}>BRAKES ×1000 PSI</Text>
      <Scale x={left.x} y={left.y} r={left.r} from={-SWEEP} to={SWEEP} fs={fs * 0.85} />
      <Scale x={right.x} y={right.y} r={right.r} from={-SWEEP} to={SWEEP} fs={fs * 0.85} />
      <Needle x={left.x} y={left.y} len={left.r * 0.92} deg={deg(readings.leftPsi)} color={COLORS.green} />
      <Needle x={right.x} y={right.y} len={right.r * 0.92} deg={deg(readings.rightPsi)} color={COLORS.green} />
      <Text style={[styles.side, { fontSize: label, left: s * 0.04, bottom: s * 0.03 }]}>L</Text>
      <Text style={[styles.side, { fontSize: label, right: s * 0.04, bottom: s * 0.03 }]}>R</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: GAP,
  },
  control: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 6,
    backgroundColor: UI.caption,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  legend: {
    color: UI.text,
    fontFamily: PFD_FONT,
    fontSize: 10,
    textAlign: "center",
  },
  switchRow: {
    alignItems: "center",
    gap: 3,
  },
  pos: {
    color: UI.label,
    fontFamily: PFD_FONT,
    fontSize: 9,
  },
  posOn: {
    color: COLORS.white,
  },
  posOff: {
    color: COLORS.amber,
  },
  slot: {
    backgroundColor: COLORS.black,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: UI.knobEdge,
  },
  slotV: {
    width: 14,
    height: 26,
  },
  slotH: {
    width: 30,
    height: 14,
  },
  toggle: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.white,
  },
  up: { left: 1, top: 1 },
  down: { left: 1, bottom: 1 },
  left: { left: 1, top: 1 },
  right: { right: 1, top: 1 },
  handle: {
    minWidth: 46,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 5,
    backgroundColor: UI.knob,
    borderWidth: 1,
    borderColor: UI.knobEdge,
    alignItems: "center",
  },
  handleOn: {
    backgroundColor: COLORS.amber,
    borderColor: COLORS.amber,
  },
  handleText: {
    color: UI.text,
    fontFamily: PFD_FONT,
    fontSize: 10,
  },
  handleTextOn: {
    color: COLORS.black,
  },
  dial: {
    backgroundColor: COLORS.black,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: UI.knobEdge,
    overflow: "hidden",
  },
  dialText: {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    color: COLORS.white,
    fontFamily: PFD_FONT,
  },
  scaleText: {
    position: "absolute",
    textAlign: "center",
    color: COLORS.white,
    fontFamily: PFD_FONT,
  },
  side: {
    position: "absolute",
    color: COLORS.white,
    fontFamily: PFD_FONT,
  },
  pivot: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.white,
  },
  tick: {
    width: 1.5,
    height: 4,
    backgroundColor: COLORS.white,
  },
});
