// The FCU on the glareshield (fcu/glareshield.ts has the layout and the
// decision): a compact A320 FCU, whole or one of its halves, at s points a
// design unit, its pushbuttons, legends and windows' labels the aircraft's
// (28 Nov 2026, the user). The windows are the knobs: an orange ring round
// each says so, brighter while a finger is on it. What it shows comes from
// fcu/display.ts; what it does goes out through the callbacks. EXPED and
// METRIC ALT are drawn but do nothing yet (the user's choice of 20 Nov
// 2026).
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { sameProps } from "@/components/flightgame/pfd/prims";
import { alpha, COLORS, FCU, GLARESHIELD } from "@/components/flightgame/theme";

import { detent } from "../haptics";
import type { FcuButton, FcuKnob, FcuView } from "./display";
import {
  ALT_STEP,
  BUTTONS,
  DIGITS,
  DOT_R,
  GS_H,
  METRIC_LEGEND,
  MID_TOP,
  PART,
  PART_BUTTONS,
  PART_KNOBS,
  partWidth,
  pbRect,
  SEPARATOR_Y,
  SEPARATORS,
  SPD_MACH_LEGEND,
  touchSlop,
  WIN,
  WINDOWS,
  isEnd,
  type GsButton,
  type GsEnd,
  type GsKnob,
  type GsPart,
} from "./glareshield";
import SevenSeg from "./SevenSeg";
import { useKnobGesture } from "./useKnobGesture";

// The ends' lights: the FDs and LS on, MASTER WARN and CAUT lit (WARN
// flashing in time with flashOn).
export type EndLights = { fd1: boolean; fd2: boolean; ls: boolean; warn: boolean; caut: boolean; flashOn: boolean };

type Props = {
  part: GsPart;
  s: number; // points a design unit
  view: FcuView;
  ends: EndLights;
  altStep: 100 | 1000;
  onAltStep: (step: 100 | 1000) => void;
  onTurn: (knob: FcuKnob, clicks: number) => void;
  onPush: (knob: FcuKnob) => void;
  onPull: (knob: FcuKnob) => void;
  onPress: (pb: FcuButton) => void;
  onEnd: (pb: GsEnd) => void;
};

// Redrawn only when what it shows changes: the game refreshes its displays
// many times a second (sameProps: the view compared by its contents).
export default React.memo(GlareshieldFcu, sameProps);

const LABELS: Record<GsButton, string> = {
  SPD_MACH: "SPD MACH",
  TRK_FPA: "HDG V/S, TRK FPA",
  LOC: "LOC",
  AP1: "AP1",
  AP2: "AP2",
  ATHR: "A/THR",
  EXPED: "EXPED",
  APPR: "APPR",
  METRIC: "METRIC ALT",
  MASTER_WARN: "MASTER WARN",
  MASTER_CAUT: "MASTER CAUT",
  FD1: "FD",
  FD2: "FD",
  LS1: "LS",
  LS2: "LS",
};
// The square pushbuttons' names, in design units.
const PB_TEXT = 18;
const KNOB_NAMES: Record<GsKnob, string> = { SPD: "Speed", HDG: "Heading", ALT: "Altitude", VS: "Vertical speed" };

function GlareshieldFcu({ part, s, view, ends, altStep, onAltStep, onTurn, onPush, onPull, onPress, onEnd }: Props) {
  const x0 = PART[part].x0;
  const X = (x: number) => (x - x0) * s; // a unit across, in points from the part's left
  const hdgV = !view.trkFpa;
  const lit = (on: boolean) => (on ? 1 : FCU.unlit);
  // The touches round a control reach halfway to its neighbours, and on
  // past the panel's foot.
  const slop = (name: GsButton | "ALT_STEP") => {
    const u = touchSlop(part, name);
    const r = name === "ALT_STEP" ? ALT_STEP : pbRect(name);
    const atFoot = r.y + r.h + u.bottom >= GS_H - 0.5;
    return { top: u.top * s, bottom: u.bottom * s + (atFoot ? 4 : 0), left: u.left * s, right: u.right * s };
  };

  const legend = (key: string, cx: number, cy: number, text: string, size = 19) => {
    const lines = text.split("\n").length;
    return (
      <Text
        key={key}
        allowFontScaling={false}
        style={[
          styles.legend,
          { left: X(cx - 60), top: (cy - (size * 1.2 * lines) / 2) * s, width: 120 * s, fontSize: size * s, lineHeight: size * 1.2 * s },
        ]}
      >
        {text}
      </Text>
    );
  };

  const endOn = (b: GsEnd) =>
    b === "FD1" ? ends.fd1 : b === "FD2" ? ends.fd2 : b === "LS1" || b === "LS2" ? ends.ls : b === "MASTER_WARN" ? ends.warn : ends.caut;
  // MASTER WARN and MASTER CAUT: their names lit red (flashing) and amber.
  const light = (b: "MASTER_WARN" | "MASTER_CAUT") => {
    const r = pbRect(b);
    const warn = b === "MASTER_WARN";
    const lit = endOn(b) && (!warn || ends.flashOn);
    return (
      <Pressable
        key={b}
        onPress={() => {
          detent();
          onEnd(b);
        }}
        hitSlop={slop(b)}
        accessibilityRole="button"
        accessibilityLabel={LABELS[b]}
        accessibilityState={{ selected: endOn(b) }}
        style={({ pressed }) => [
          styles.face,
          {
            left: X(r.x),
            top: r.y * s,
            width: r.w * s,
            height: r.h * s,
            borderRadius: 6 * s,
            borderWidth: Math.max(1, 2.5 * s),
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={2}
          style={[
            styles.pbText,
            {
              width: (r.w - 8) * s,
              fontSize: PB_TEXT * 0.95 * s,
              lineHeight: PB_TEXT * 1.1 * s,
              fontWeight: "800",
              color: warn ? COLORS.red : COLORS.amber,
              opacity: lit ? 1 : FCU.unlit * 3,
            },
          ]}
        >
          {warn ? "MASTER\nWARN" : "MASTER\nCAUT"}
        </Text>
      </Pressable>
    );
  };

  const button = (b: GsButton) => {
    if (b === "MASTER_WARN" || b === "MASTER_CAUT") return light(b);
    const r = pbRect(b);
    const round = BUTTONS[b].round;
    const on = isEnd(b) ? endOn(b) : view.lights[b];
    return (
      <Pressable
        key={b}
        onPress={() => {
          detent();
          if (isEnd(b)) onEnd(b);
          else onPress(b);
        }}
        hitSlop={slop(b)}
        accessibilityRole="button"
        accessibilityLabel={LABELS[b]}
        accessibilityState={round ? undefined : { selected: on }}
        style={({ pressed }) => [
          round ? styles.round : styles.face,
          {
            left: X(r.x),
            top: r.y * s,
            width: r.w * s,
            height: r.h * s,
            borderRadius: round ? (r.w * s) / 2 : 6 * s,
            borderWidth: Math.max(1, 2.5 * s),
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}
      >
        {!round && (
          <>
            <View style={{ gap: 3 * s }}>
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={{
                    width: r.w * 0.46 * s,
                    height: Math.max(1, 2.6 * s),
                    borderRadius: 1,
                    backgroundColor: on ? FCU.barOn : FCU.barOff,
                  }}
                />
              ))}
            </View>
            {/* Its whole name, as engraved on the aircraft's: smaller
                rather than cut where the phone's font runs wide. */}
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={[styles.pbText, { width: (r.w - 10) * s, fontSize: PB_TEXT * s, lineHeight: PB_TEXT * 1.15 * s, marginTop: 4 * s }]}
            >
              {LABELS[b]}
            </Text>
          </>
        )}
      </Pressable>
    );
  };

  const knobs = PART_KNOBS[part].map((k) => {
    const w = WINDOWS[k];
    let labels: [string, boolean][];
    let text: string;
    let dot: boolean | null = null;
    switch (k) {
      case "SPD":
        labels = [
          ["SPD", !view.spd.mach],
          ["MACH", view.spd.mach],
        ];
        text = view.spd.text;
        dot = view.spd.dot;
        break;
      case "HDG":
        labels = [
          ["HDG", hdgV],
          ["TRK", !hdgV],
          ["LAT", true],
        ];
        text = view.hdg.text;
        dot = view.hdg.dot;
        break;
      case "ALT":
        labels = [
          ["ALT", true],
          ["LVL/CH", true],
        ];
        text = view.alt.text;
        dot = view.alt.dot;
        break;
      case "VS":
        labels = [
          ["V/S", hdgV],
          ["FPA", !hdgV],
        ];
        text = view.vs.text;
        break;
    }
    return (
      <KnobWindow
        key={k}
        name={KNOB_NAMES[k]}
        value={text}
        s={s}
        left={X(w.x)}
        top={w.y * s}
        width={w.w * s}
        height={w.h * s}
        onTurn={(n) => onTurn(k, n)}
        onPush={() => onPush(k)}
        onPull={() => onPull(k)}
      >
        <View pointerEvents="none" style={[styles.labels, { left: WIN.pad * s, top: (WIN.labelY - w.y) * s, gap: 7 * s }]}>
          {labels.map(([t, on]) => (
            <Text
              key={t}
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.lcdLabel, { fontSize: WIN.labelSize * s, lineHeight: WIN.labelSize * 1.25 * s, opacity: lit(on) }]}
            >
              {t}
            </Text>
          ))}
        </View>
        <SevenSeg s={s} x={WIN.pad} y={WIN.digitY - w.y} text={text} {...DIGITS[k]} />
        {dot !== null && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: (w.w - WIN.pad / 2 - 2 * DOT_R - 4) * s,
              top: (WIN.digitY - w.y + DIGITS[k].h / 2 - DOT_R) * s,
              width: 2 * DOT_R * s,
              height: 2 * DOT_R * s,
              borderRadius: DOT_R * s,
              backgroundColor: FCU.digit,
              opacity: lit(dot),
            }}
          />
        )}
      </KnobWindow>
    );
  });

  const has = (b: GsButton) => PART_BUTTONS[part].includes(b);
  return (
    <View style={[styles.panel, { width: partWidth(part) * s, height: GS_H * s, borderRadius: 10 * s }]}>
      {/* The panel's lit top edge. */}
      <View pointerEvents="none" style={[styles.sheen, { left: 10 * s, right: 10 * s }]} />
      {/* The orange lines between the sections, under the windows. */}
      {SEPARATORS.filter((x) => x > PART[part].x0 + 12 && x < PART[part].x1 - 12).map((x) => (
        <View
          key={x}
          pointerEvents="none"
          style={[styles.line, { left: X(x) - Math.max(1, 1.25 * s), top: SEPARATOR_Y.y0 * s, width: Math.max(1, 2.5 * s), height: (SEPARATOR_Y.y1 - SEPARATOR_Y.y0) * s }]}
        />
      ))}
      {knobs}
      {/* The middle's top: the HDG-V/S/TRK-FPA pushbutton between its legends. */}
      {has("TRK_FPA") && (
        <>
          {legend("hdgTrk", MID_TOP.cx - MID_TOP.legendDx, MID_TOP.cy, "HDG\nTRK")}
          {legend("vsFpa", MID_TOP.cx + MID_TOP.legendDx, MID_TOP.cy, "V/S\nFPA")}
        </>
      )}
      {has("SPD_MACH") && legend("spdMach", SPD_MACH_LEGEND.cx, SPD_MACH_LEGEND.cy, "SPD\nMACH", 18)}
      {has("METRIC") && legend("metric", METRIC_LEGEND.cx, METRIC_LEGEND.cy, "METRIC\nALT", 18)}
      {PART_BUTTONS[part].map(button)}
      {/* The altitude's 100/1000 selector: a tap moves it to the other. */}
      {part !== "left" && (
        <Pressable
          onPress={() => {
            detent();
            onAltStep(altStep === 100 ? 1000 : 100);
          }}
          hitSlop={slop("ALT_STEP")}
          accessibilityRole="button"
          accessibilityLabel={`Altitude steps of ${altStep} feet`}
          accessibilityHint={`Tap for steps of ${altStep === 100 ? 1000 : 100} feet`}
          style={[styles.step, { left: X(ALT_STEP.x), top: ALT_STEP.y * s, width: ALT_STEP.w * s, height: ALT_STEP.h * s, gap: 4 * s }]}
        >
          {([100, 1000] as const).map((step) => (
            <Text
              key={step}
              allowFontScaling={false}
              style={[
                styles.stepText,
                {
                  fontSize: 19 * s,
                  lineHeight: 23 * s,
                  opacity: altStep === step ? 1 : 0.5,
                  textDecorationLine: altStep === step ? "underline" : "none",
                },
              ]}
            >
              {step}
            </Text>
          ))}
        </Pressable>
      )}
    </View>
  );
}

// A knob's window: the gesture is the window's; its orange ring brightens
// while a finger is on it.
function KnobWindow({
  name,
  value,
  s,
  left,
  top,
  width,
  height,
  onTurn,
  onPush,
  onPull,
  children,
}: {
  name: string;
  value: string;
  s: number;
  left: number;
  top: number;
  width: number;
  height: number;
  onTurn: (clicks: number) => void;
  onPush: () => void;
  onPull: () => void;
  children: React.ReactNode;
}) {
  // Reaching halfway to the neighbouring windows and pushbuttons, and up
  // over the strip.
  const { pan, active } = useKnobGesture({ onTurn, onPush, onPull }, { top: 6, bottom: 2, left: 2, right: 2 });
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${name} knob`}
        accessibilityValue={{ text: value.replace(/o/g, "0").replace(/-{3,}/, "dashes") }}
        accessibilityHint="Swipe across to turn, tap to push, swipe down to pull"
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }, { name: "activate", label: "push" }, { name: "longpress", label: "pull" }]}
        onAccessibilityAction={(e) => {
          const a = e.nativeEvent.actionName;
          if (a === "increment") onTurn(1);
          else if (a === "decrement") onTurn(-1);
          else if (a === "activate") onPush();
          else if (a === "longpress") onPull();
        }}
        style={[
          styles.window,
          {
            left,
            top,
            width,
            height,
            borderRadius: 7 * s,
            borderWidth: Math.max(1, 2.5 * s),
            borderColor: active ? FCU.ring : alpha(FCU.ring, 0.55),
            backgroundColor: active ? FCU.lcdActive : FCU.lcd,
          },
        ]}
      >
        {children}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: FCU.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: FCU.panelEdge,
    overflow: "hidden",
  },
  sheen: {
    position: "absolute",
    top: 0,
    height: 1,
    backgroundColor: FCU.sheen,
  },
  window: {
    position: "absolute",
  },
  labels: {
    position: "absolute",
    flexDirection: "row",
  },
  lcdLabel: {
    color: FCU.digit,
    fontWeight: "600",
    includeFontPadding: false,
  },
  legend: {
    position: "absolute",
    color: FCU.legend,
    fontWeight: "600",
    textAlign: "center",
    includeFontPadding: false,
  },
  face: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: FCU.face,
    borderColor: FCU.faceEdge,
  },
  round: {
    position: "absolute",
    backgroundColor: FCU.roundFace,
    borderColor: FCU.faceEdge,
  },
  pbText: {
    color: FCU.text,
    fontWeight: "700",
    textAlign: "center",
    includeFontPadding: false,
  },
  line: {
    position: "absolute",
    backgroundColor: FCU.ring,
  },
  step: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    color: FCU.legend,
    fontWeight: "600",
    textAlign: "center",
    includeFontPadding: false,
  },
});

// The glareshield under the windshield's edge that the FCU lies on: the
// coaming shading down to its lip over the displays.
export function GlareshieldStrip({ style, children }: { style: ViewStyle; children?: React.ReactNode }) {
  return (
    <View style={[stripStyles.strip, STRIP_SHADE, style]}>
      {children}
      <View pointerEvents="none" style={stripStyles.lip} />
    </View>
  );
}

const STRIP_SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: `linear-gradient(180deg, ${GLARESHIELD.top} 0%, ${GLARESHIELD.bottom} 100%)`,
} as ViewStyle;

const stripStyles = StyleSheet.create({
  strip: {
    position: "absolute",
    backgroundColor: GLARESHIELD.bottom,
  },
  lip: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    borderTopWidth: 1,
    borderTopColor: GLARESHIELD.lip,
    backgroundColor: GLARESHIELD.lipShade,
  },
});
