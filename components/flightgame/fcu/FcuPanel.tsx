// The FCU (decided 20 Nov 2026, the user, from a picture of an A320 FCU):
// a blue-grey panel 1000 design units across and FCU_H high, as the
// picture is laid out. Along its top the black windows with the orange
// seven-segment digits: SPD/MACH, HDG/TRK (LAT), the HDG-V/S or TRK-FPA
// indication, and ALT with LVL/CH and V/S/FPA. Under them, left to right:
// the SPD/MACH pushbutton and the speed knob; the heading knob over LOC;
// the HDG-V/S/TRK-FPA pushbutton over AP1, AP2 and A/THR; the altitude
// knob with its 100/1000 selector over EXPED; METRIC ALT; the V/S knob
// (push to level off) over APPR. What it shows comes from fcu/display.ts;
// what it does goes out through the callbacks. NAV, EXPED and METRIC ALT
// are drawn but not working yet (the user's choice).
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { sameProps } from "@/components/flightgame/pfd/prims";
import { FCU } from "@/components/flightgame/theme";

import { detent } from "../haptics";
import type { FcuButton, FcuKnob, FcuView } from "./display";
import FcuKnobView from "./FcuKnob";
import SevenSeg from "./SevenSeg";

export const FCU_H = 352;

type Props = {
  width: number;
  view: FcuView;
  altStep: 100 | 1000;
  onAltStep: (step: 100 | 1000) => void;
  onTurn: (knob: FcuKnob, clicks: number) => void;
  onPush: (knob: FcuKnob) => void;
  onPull: (knob: FcuKnob) => void;
  onPress: (pb: FcuButton) => void;
};

// The windows' digits: their cells' size and gap (design units).
const DIGIT = { w: 26, h: 38, gap: 9 };
const ALT_DIGIT = { w: 23, h: 38, gap: 7 };
const VS_DIGIT = { w: 21, h: 38, gap: 6 };
const LCD = { x0: 78, x1: 922, y0: 30, y1: 104 };
const KNOB = { ring: 57, knob: 40 };
const PB = { w: 66, h: 54 };
const ROUND = 23;

// Redrawn only when what it shows changes: the game refreshes its displays
// many times a second (sameProps: the view compared by its contents).
export default React.memo(FcuPanel, sameProps);

function FcuPanel({ width, view, altStep, onAltStep, onTurn, onPush, onPull, onPress }: Props) {
  const s = width / 1000;
  const lit = (on: boolean) => (on ? 1 : FCU.unlit);
  // A legend in the panel's orange, centred on (x, y).
  const legend = (key: string, x: number, y: number, text: string, size = 17, opacity = 1) => (
    <Text
      key={key}
      numberOfLines={text.includes("\n") ? 4 : 1}
      allowFontScaling={false}
      style={[
        styles.legend,
        {
          left: (x - 80) * s,
          top: (y - size * (text.split("\n").length * 0.62)) * s,
          width: 160 * s,
          fontSize: size * s,
          lineHeight: size * 1.2 * s,
          opacity,
        },
      ]}
    >
      {text}
    </Text>
  );
  const square = (pb: FcuButton, x: number, y: number, label: string) => (
    <Pressable
      key={pb}
      onPress={() => {
        detent();
        onPress(pb);
      }}
      hitSlop={6 * s + 4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: view.lights[pb] }}
      style={({ pressed }) => [
        styles.face,
        {
          left: (x - PB.w / 2) * s,
          top: (y - PB.h / 2) * s,
          width: PB.w * s,
          height: PB.h * s,
          borderRadius: 7 * s,
          borderWidth: Math.max(1, 3 * s),
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
      ]}
    >
      <View style={{ marginTop: 7 * s, gap: 3.5 * s }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              width: PB.w * 0.5 * s,
              height: Math.max(1.5, 3.2 * s),
              borderRadius: 1,
              backgroundColor: view.lights[pb] ? FCU.barOn : FCU.barOff,
            }}
          />
        ))}
      </View>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.pbText, { fontSize: 15 * s, marginTop: 4 * s }]}>
        {label}
      </Text>
    </Pressable>
  );
  const round = (pb: FcuButton, x: number, y: number, label: string) => (
    <Pressable
      key={pb}
      onPress={() => {
        detent();
        onPress(pb);
      }}
      hitSlop={10 * s + 6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.round,
        {
          left: (x - ROUND) * s,
          top: (y - ROUND) * s,
          width: 2 * ROUND * s,
          height: 2 * ROUND * s,
          borderRadius: ROUND * s,
          borderWidth: Math.max(1, 3 * s),
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
      ]}
    />
  );
  const knob = (k: FcuKnob, x: number, y: number, label: string, heading?: boolean) => (
    <FcuKnobView
      key={k}
      s={s}
      cx={x}
      cy={y}
      ring={KNOB.ring}
      knob={KNOB.knob}
      heading={heading}
      label={label}
      onTurn={(n) => onTurn(k, n)}
      onPush={() => onPush(k)}
      onPull={() => onPull(k)}
    />
  );
  const dot = (key: string, x: number, on: boolean) => (
    <View
      key={key}
      style={{
        position: "absolute",
        left: (x - 7) * s,
        top: (76 - 7) * s,
        width: 14 * s,
        height: 14 * s,
        borderRadius: 7 * s,
        backgroundColor: FCU.digit,
        opacity: lit(on),
      }}
    />
  );
  // The windows' labels, lit or faint.
  const lcdLabel = (key: string, x: number, y: number, text: string, on: boolean, size = 16) => (
    <Text
      key={key}
      allowFontScaling={false}
      numberOfLines={1}
      pointerEvents="none"
      style={[styles.lcdLabel, { left: x * s, top: y * s, fontSize: size * s, lineHeight: size * 1.15 * s, opacity: lit(on) }]}
    >
      {text}
    </Text>
  );
  const v = view;
  const hdgV = !v.trkFpa;
  return (
    <View style={[styles.panel, { width, height: FCU_H * s, borderRadius: 12 * s, borderWidth: Math.max(1, 2 * s) }]}>
      {/* The screws at the corners. */}
      {[
        [16, 16],
        [984, 16],
        [16, FCU_H - 16],
        [984, FCU_H - 16],
      ].map(([x, y], i) => (
        <View
          key={`sc${i}`}
          style={{ position: "absolute", left: (x - 6) * s, top: (y - 6) * s, width: 12 * s, height: 12 * s, borderRadius: 6 * s, backgroundColor: FCU.screw }}
        />
      ))}
      {/* The windows. */}
      <View
        style={{
          position: "absolute",
          left: LCD.x0 * s,
          top: LCD.y0 * s,
          width: (LCD.x1 - LCD.x0) * s,
          height: (LCD.y1 - LCD.y0) * s,
          borderRadius: 6 * s,
          backgroundColor: FCU.lcd,
          borderWidth: Math.max(1, 2 * s),
          borderColor: FCU.lcdEdge,
        }}
      />
      <View style={{ position: "absolute", left: 494 * s, top: LCD.y0 * s, width: 8 * s, height: (LCD.y1 - LCD.y0) * s, backgroundColor: FCU.lcdEdge }} />
      {lcdLabel("spd", 90, 35, "SPD", !v.spd.mach)}
      {lcdLabel("mach", 128, 35, "MACH", v.spd.mach)}
      <SevenSeg s={s} x={92} y={58} text={v.spd.text} {...DIGIT} />
      {dot("spdDot", 214, v.spd.dot)}
      {lcdLabel("hdg", 250, 35, "HDG", hdgV)}
      {lcdLabel("trk", 288, 35, "TRK", !hdgV)}
      {lcdLabel("lat", 326, 35, "LAT", false)}
      <SevenSeg s={s} x={252} y={58} text={v.hdg.text} {...DIGIT} />
      {dot("hdgDot", 374, v.hdg.dot)}
      {lcdLabel("hdg2", 430, 46, "HDG", hdgV, 17)}
      {lcdLabel("trk2", 430, 70, "TRK", !hdgV, 17)}
      {lcdLabel("vs2", 512, 46, "V/S", hdgV, 17)}
      {lcdLabel("fpa2", 512, 70, "FPA", !hdgV, 17)}
      {lcdLabel("alt", 600, 35, "ALT", true)}
      {lcdLabel("lvl", 660, 35, "LVL/CH", true)}
      <View style={{ position: "absolute", left: 642 * s, top: 44 * s, width: 14 * s, height: Math.max(1, 2 * s), backgroundColor: FCU.digit }} />
      <View style={{ position: "absolute", left: 730 * s, top: 44 * s, width: 40 * s, height: Math.max(1, 2 * s), backgroundColor: FCU.digit }} />
      {lcdLabel("vs", 800, 35, "V/S", hdgV)}
      {lcdLabel("fpa", 842, 35, "FPA", !hdgV)}
      <SevenSeg s={s} x={588} y={58} text={v.alt.text} {...ALT_DIGIT} />
      {dot("altDot", 752, v.alt.dot)}
      <SevenSeg s={s} x={782} y={58} text={v.vs.text} {...VS_DIGIT} />
      {/* The legends, under the controls, taking no touches. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {legend("lSpd", 42, 206, "SPD\nMACH")}
        {legend("lHdgTrk", 448, 150, "HDG\nTRK")}
        {legend("lVsFpa", 553, 150, "V/S\nFPA")}
        {legend("lMetric", 782, 214, "METRIC\nALT")}
        {legend("lUp", 884, 134, "UP", 15)}
        {legend("lDn", 884, 277, "DN", 15)}
        {legend("lLevel", 968, 214, "PUSH\nTO\nLEVEL\nOFF", 13)}
      </View>
      {/* The orange lines between the sections. */}
      <View style={[styles.line, { left: 402 * s, top: 122 * s, width: Math.max(1, 3 * s), height: 210 * s }]} />
      <View style={[styles.line, { left: 600 * s, top: 122 * s, width: Math.max(1, 3 * s), height: 210 * s }]} />
      {/* Speed. */}
      {round("SPD_MACH", 42, 150, "SPD MACH")}
      {knob("SPD", 140, 205, "Speed knob")}
      {/* Heading. */}
      {knob("HDG", 310, 205, "Heading knob", true)}
      {square("LOC", 310, 316, "LOC")}
      {/* The middle: HDG-V/S / TRK-FPA, AP1, AP2, A/THR. */}
      {round("TRK_FPA", 500, 150, "HDG V/S, TRK FPA")}
      {square("AP1", 456, 226, "AP1")}
      {square("AP2", 544, 226, "AP2")}
      {square("ATHR", 500, 306, "A/THR")}
      {/* Altitude: the 100/1000 selector. */}
      {([100, 1000] as const).map((step) => (
        <Pressable
          key={`st${step}`}
          onPress={() => {
            detent();
            onAltStep(step);
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Altitude steps of ${step} feet`}
          accessibilityState={{ selected: altStep === step }}
          style={{ position: "absolute", left: (step === 100 ? 622 : 690) * s, top: 114 * s, width: (step === 100 ? 52 : 64) * s, height: 30 * s }}
        >
          <Text
            allowFontScaling={false}
            style={[
              styles.step,
              { fontSize: 17 * s, lineHeight: 22 * s, opacity: altStep === step ? 1 : 0.55, textDecorationLine: altStep === step ? "underline" : "none" },
            ]}
          >
            {step}
          </Text>
        </Pressable>
      ))}
      {knob("ALT", 680, 205, "Altitude knob")}
      {square("EXPED", 680, 316, "EXPED")}
      {round("METRIC", 782, 150, "METRIC ALT")}
      {/* V/S. */}
      {knob("VS", 884, 205, "Vertical speed knob")}
      {square("APPR", 884, 316, "APPR")}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: FCU.panel,
    borderColor: FCU.panelEdge,
    overflow: "hidden",
  },
  legend: {
    position: "absolute",
    color: FCU.legend,
    fontWeight: "600",
    textAlign: "center",
    includeFontPadding: false,
  },
  lcdLabel: {
    position: "absolute",
    color: FCU.digit,
    fontWeight: "600",
    includeFontPadding: false,
  },
  face: {
    position: "absolute",
    alignItems: "center",
    backgroundColor: FCU.face,
    borderColor: FCU.faceEdge,
  },
  pbText: {
    color: FCU.text,
    fontWeight: "700",
    includeFontPadding: false,
  },
  round: {
    position: "absolute",
    backgroundColor: FCU.roundFace,
    borderColor: FCU.faceEdge,
  },
  line: {
    position: "absolute",
    backgroundColor: FCU.ring,
  },
  step: {
    color: FCU.legend,
    fontWeight: "600",
    textAlign: "center",
    includeFontPadding: false,
  },
});
