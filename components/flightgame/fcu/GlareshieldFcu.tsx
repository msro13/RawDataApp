// The FCU on the glareshield (fcu/glareshield.ts has the layout and the
// decisions): since 14 Dec 2026 as on the user's picture of an FCU, a
// light blue-grey panel with two black windows, white digits, the knobs
// under them and the pushbuttons between them, whole or one of its halves,
// at s points a design unit. Each knob turns from itself and from its
// window: a ring round the knob, or the window's half lighter, while a
// finger is on it. What it shows comes from fcu/display.ts; what it does
// goes out through the callbacks. TRUE-MAG, METRES and ALT (EXPED's place)
// are drawn but do nothing.
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { sameProps } from "@/components/flightgame/pfd/prims";
import { FCU, GLARESHIELD } from "@/components/flightgame/theme";

import { detent } from "../haptics";
import type { FcuButton, FcuKnob, FcuView } from "./display";
import {
  ALT_STEPS,
  BUTTONS,
  DIGITS,
  DOT_R,
  GS_H,
  isEnd,
  KNOB_R,
  KNOBS,
  knobRect,
  LCD,
  MID_TOP,
  PART,
  PART_BUTTONS,
  PART_KNOBS,
  partWidth,
  pbRect,
  ROUND_R,
  TOP_LEGENDS,
  touchSlop,
  TRUE_MAG,
  WIN,
  WINDOWS,
  type GsButton,
  type GsEnd,
  type GsKnob,
  type GsPart,
  type GsStep,
  type Rect,
} from "./glareshield";
import SevenSeg from "./SevenSeg";
import { useKnobGesture } from "./useKnobGesture";

// The game's lights on it: the FDs (either on lights the FD pushbutton)
// and LS on, MASTER WARN and CAUT lit (WARN flashing in time with flashOn).
export type EndLights = { fd: boolean; ls: boolean; warn: boolean; caut: boolean; flashOn: boolean };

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
  FD: "FD",
  AP1: "AP1",
  AP2: "AP2",
  ATHR: "A/THR",
  EXPED: "ALT", // as on the picture, where the A320 has EXPED
  APPR: "APPR",
  METRIC: "METRES",
  MASTER_WARN: "MASTER WARN",
  MASTER_CAUT: "MASTER CAUT",
  LS1: "LS",
  LS2: "LS",
};
// The square pushbuttons' names and the legends, in design units.
const PB_TEXT = 14;
const LEGEND = 15;
const KNOB_NAMES: Record<GsKnob, string> = { SPD: "Speed", HDG: "Heading", ALT: "Altitude", VS: "Vertical speed" };
const STEP_OF: Record<GsStep, 100 | 1000> = { ALT_100: 100, ALT_1000: 1000 };

function GlareshieldFcu({ part, s, view, ends, altStep, onAltStep, onTurn, onPush, onPull, onPress, onEnd }: Props) {
  const x0 = PART[part].x0;
  const X = (x: number) => (x - x0) * s; // a unit across, in points from the part's left
  const box = (r: Rect) => ({ left: X(r.x), top: r.y * s, width: r.w * s, height: r.h * s });
  const hdgV = !view.trkFpa;
  // The touches round a control reach halfway to its neighbours, and on
  // past the panel's foot.
  const slop = (name: GsButton | GsStep) => {
    const u = touchSlop(part, name);
    const r = name === "ALT_100" || name === "ALT_1000" ? ALT_STEPS[name] : pbRect(name);
    const atFoot = r.y + r.h + u.bottom >= GS_H - 0.5;
    return { top: u.top * s, bottom: u.bottom * s + (atFoot ? 4 : 0), left: u.left * s, right: u.right * s };
  };
  const shown = (x: number) => x > PART[part].x0 && x < PART[part].x1;

  const legend = (key: string, cx: number, cy: number, text: string, opacity = 1, size = LEGEND) => (
    <Text
      key={key}
      allowFontScaling={false}
      numberOfLines={1}
      style={[
        styles.legend,
        { left: X(cx - 60), top: (cy - (size * 1.2) / 2) * s, width: 120 * s, fontSize: size * s, lineHeight: size * 1.2 * s, opacity },
      ]}
    >
      {text}
    </Text>
  );

  const endOn = (b: GsEnd) =>
    b === "FD" ? ends.fd : b === "LS1" || b === "LS2" ? ends.ls : b === "MASTER_WARN" ? ends.warn : ends.caut;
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
          box(r),
          { borderRadius: 6 * s, borderWidth: Math.max(1, 2.5 * s), transform: [{ scale: pressed ? 0.94 : 1 }] },
        ]}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={2}
          style={[
            styles.pbText,
            {
              width: (r.w - 8) * s,
              fontSize: PB_TEXT * s,
              lineHeight: PB_TEXT * 1.3 * s,
              fontWeight: "800",
              color: warn ? "#ff3b30" : "#ffb020",
              opacity: lit ? 1 : 0.25,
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
          box(r),
          {
            borderRadius: round ? (r.w * s) / 2 : 5 * s,
            borderWidth: Math.max(1, (round ? 3 : 2.5) * s),
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}
      >
        {!round && (
          <>
            <View style={{ gap: 2 * s }}>
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={{
                    width: r.w * 0.5 * s,
                    height: Math.max(1, 2.4 * s),
                    borderRadius: 1,
                    backgroundColor: on ? FCU.barOn : FCU.barOff,
                  }}
                />
              ))}
            </View>
            {/* Its whole name: smaller rather than cut where the phone's
                font runs wide. */}
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={[styles.pbText, { width: (r.w - 8) * s, fontSize: PB_TEXT * s, lineHeight: PB_TEXT * 1.3 * s, marginTop: 1.5 * s }]}
            >
              {LABELS[b]}
            </Text>
          </>
        )}
      </Pressable>
    );
  };

  // What a knob's window shows: the mode's name, the digits, the managed
  // dot, the speed's KT and the heading's degree sign.
  const windowFace = (k: GsKnob) => {
    const w = WINDOWS[k];
    let label: string;
    let text: string;
    let dot: boolean | null = null;
    let unit: string | null = null;
    switch (k) {
      case "SPD":
        label = view.spd.mach ? "MACH" : "SPD";
        text = view.spd.text;
        dot = view.spd.dot;
        unit = view.spd.mach ? null : "KT";
        break;
      case "HDG":
        label = hdgV ? "HDG" : "TRK";
        text = view.hdg.text;
        dot = view.hdg.dot;
        unit = "°";
        break;
      case "ALT":
        label = "ALT";
        text = view.alt.text;
        dot = view.alt.dot;
        break;
      case "VS":
        label = hdgV ? "V/S" : "FPA";
        text = view.vs.text;
        break;
    }
    const d = DIGITS[k];
    const digitsW = 3 * (d.w + d.gap);
    return (
      <>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.lcdLabel, { left: WIN.pad * s, top: (WIN.labelY - w.y) * s, fontSize: WIN.labelSize * s, lineHeight: WIN.labelSize * 1.2 * s }]}
        >
          {label}
        </Text>
        <SevenSeg s={s} x={WIN.pad} y={WIN.digitY - w.y} text={text} {...d} />
        {unit !== null && (
          <Text
            allowFontScaling={false}
            style={[
              styles.lcdLabel,
              {
                left: (WIN.pad + digitsW + 2) * s,
                top: (WIN.digitY - w.y + d.h - (unit === "°" ? d.h : 15)) * s,
                fontSize: (unit === "°" ? 20 : 13) * s,
                lineHeight: (unit === "°" ? 20 : 15) * s,
              },
            ]}
          >
            {unit}
          </Text>
        )}
        {dot !== null && (
          <View
            style={{
              position: "absolute",
              left: (w.w - 24) * s,
              top: (WIN.digitY - w.y + d.h / 2 - DOT_R) * s,
              width: 2 * DOT_R * s,
              height: 2 * DOT_R * s,
              borderRadius: DOT_R * s,
              backgroundColor: FCU.digit,
              opacity: dot ? 1 : FCU.unlit,
            }}
          />
        )}
      </>
    );
  };

  const knobs = PART_KNOBS[part].flatMap((k) => {
    const handlers = { onTurn: (n: number) => onTurn(k, n), onPush: () => onPush(k), onPull: () => onPull(k) };
    const value = k === "SPD" ? view.spd.text : k === "HDG" ? view.hdg.text : k === "ALT" ? view.alt.text : view.vs.text;
    return [
      <KnobZone key={k} name={KNOB_NAMES[k]} value={value} frame={box(WINDOWS[k])} radius={5 * s} slop={{ top: 4, bottom: 2, left: 2, right: 2 }} {...handlers}>
        {(active) => (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: active ? FCU.lcdActive : "transparent" }]}>
            {windowFace(k)}
          </View>
        )}
      </KnobZone>,
      <KnobZone key={`${k}_KNOB`} frame={box(knobRect(k))} radius={0} slop={{ top: 2, bottom: 2, left: 4, right: 4 }} {...handlers}>
        {(active) => <Knob kind={k} s={s} active={active} />}
      </KnobZone>,
    ];
  });

  const has = (b: GsButton) => PART_BUTTONS[part].includes(b);
  const left = part !== "right";
  const right = part !== "left";
  return (
    <View style={[styles.panel, { width: partWidth(part) * s, height: GS_H * s, borderRadius: 10 * s }]}>
      {/* The panel's lit top edge. */}
      <View pointerEvents="none" style={[styles.sheen, { left: 10 * s, right: 10 * s }]} />
      {/* The windows' black glass in their grey rims, under the knobs'
          halves. */}
      {(left ? [LCD.left] : []).concat(right ? [LCD.right] : []).map((r) => (
        <View
          key={r.x}
          pointerEvents="none"
          style={[styles.lcd, box({ x: r.x - 3, y: r.y - 3, w: r.w + 6, h: r.h + 6 }), { borderRadius: 7 * s, borderWidth: Math.max(1, 3 * s) }]}
        />
      ))}
      {/* The top row's legends, TRUE-MAG's pushbutton (drawn only). */}
      {TOP_LEGENDS.filter((l) => shown(l.cx)).map((l) =>
        legend(l.text, l.cx, BUTTONS.SPD_MACH.cy, l.text, l.text === "SPD" || l.text === "MACH" ? ((l.text === "MACH") === view.spd.mach ? 1 : 0.6) : 1)
      )}
      {left && (
        <View
          pointerEvents="none"
          style={[
            styles.round,
            box({ x: TRUE_MAG.cx - ROUND_R, y: TRUE_MAG.cy - ROUND_R, w: 2 * ROUND_R, h: 2 * ROUND_R }),
            { borderRadius: ROUND_R * s, borderWidth: Math.max(1, 3 * s) },
          ]}
        />
      )}
      {/* The middle's top: the HDG-V/S/TRK-FPA pushbutton between its
          legends, the one in use bright. */}
      {has("TRK_FPA") && (
        <>
          {legend("hdgVs", MID_TOP.cx, MID_TOP.cy - MID_TOP.legendDy, "HDG   V/S", hdgV ? 1 : 0.55)}
          {legend("trkFpa", MID_TOP.cx, MID_TOP.cy + MID_TOP.legendDy, "TRK   FPA", hdgV ? 0.55 : 1)}
        </>
      )}
      {/* V/S's UP and DN beside its knob. */}
      {right && (
        <>
          {legend("up", KNOBS.VS.cx - KNOB_R - 26, KNOBS.VS.cy - 22, "UP", 1, 13)}
          {legend("dn", KNOBS.VS.cx - KNOB_R - 26, KNOBS.VS.cy + 22, "DN", 1, 13)}
        </>
      )}
      {knobs}
      {PART_BUTTONS[part].map(button)}
      {/* The altitude's steps either side of its knob's top: a tap picks
          one. */}
      {right &&
        (Object.keys(ALT_STEPS) as GsStep[]).map((st) => {
          const step = STEP_OF[st];
          return (
            <Pressable
              key={st}
              onPress={() => {
                detent();
                onAltStep(step);
              }}
              hitSlop={slop(st)}
              accessibilityRole="button"
              accessibilityLabel={`Altitude steps of ${step} feet`}
              accessibilityState={{ selected: altStep === step }}
              style={[styles.step, box(ALT_STEPS[st])]}
            >
              <Text
                allowFontScaling={false}
                style={[
                  styles.stepText,
                  {
                    fontSize: LEGEND * s,
                    lineHeight: LEGEND * 1.2 * s,
                    opacity: altStep === step ? 1 : 0.5,
                    textDecorationLine: altStep === step ? "underline" : "none",
                  },
                ]}
              >
                {step}
              </Text>
            </Pressable>
          );
        })}
    </View>
  );
}

// A knob's touches, on its window's half or on the knob: the gesture is
// the zone's; `children` draws it, lighter while a finger is on it. The
// window's half is the one VoiceOver finds.
function KnobZone({
  name,
  value,
  frame,
  radius,
  slop,
  onTurn,
  onPush,
  onPull,
  children,
}: {
  name?: string;
  value?: string;
  frame: { left: number; top: number; width: number; height: number };
  radius: number;
  slop: { top: number; bottom: number; left: number; right: number };
  onTurn: (clicks: number) => void;
  onPush: () => void;
  onPull: () => void;
  children: (active: boolean) => React.ReactNode;
}) {
  const { pan, active } = useKnobGesture({ onTurn, onPush, onPull }, slop);
  const a11y = name !== undefined;
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible={a11y}
        importantForAccessibility={a11y ? "yes" : "no-hide-descendants"}
        accessibilityElementsHidden={!a11y}
        accessibilityRole={a11y ? "adjustable" : undefined}
        accessibilityLabel={a11y ? `${name} knob` : undefined}
        accessibilityValue={a11y && value ? { text: value.replace(/o/g, "0").replace(/-{3,}/, "dashes") } : undefined}
        accessibilityHint={a11y ? "Swipe across to turn, tap to push, swipe down to pull" : undefined}
        accessibilityActions={
          a11y ? [{ name: "increment" }, { name: "decrement" }, { name: "activate", label: "push" }, { name: "longpress", label: "pull" }] : undefined
        }
        onAccessibilityAction={(e) => {
          const a = e.nativeEvent.actionName;
          if (a === "increment") onTurn(1);
          else if (a === "decrement") onTurn(-1);
          else if (a === "activate") onPush();
          else if (a === "longpress") onPull();
        }}
        style={[styles.zone, frame, { borderRadius: radius }]}
      >
        {children(active)}
      </View>
    </GestureDetector>
  );
}

// A knob, drawn in its square (knobRect): a shadow, then its skirt (a
// plain disc; the heading's a white star; the altitude's serrated), the
// dark ring and the light cap; the heading's triangle, the altitude's
// pointer. A white ring round it while a finger turns it.
function Knob({ kind, s, active }: { kind: GsKnob; s: number; active: boolean }) {
  const r = KNOB_R;
  const c = knobRect(kind).w / 2; // the square's centre, in units from its corner
  const disc = (key: string, rad: number, color: string, extra?: ViewStyle) => (
    <View
      key={key}
      style={[
        styles.abs,
        { left: (c - rad) * s, top: (c - rad) * s, width: 2 * rad * s, height: 2 * rad * s, borderRadius: rad * s, backgroundColor: color },
        extra,
      ]}
    />
  );
  const square = (key: string, deg: number, color: string, side = r * Math.SQRT2) => (
    <View
      key={key}
      style={[
        styles.abs,
        {
          left: (c - side / 2) * s,
          top: (c - side / 2) * s,
          width: side * s,
          height: side * s,
          borderRadius: 2 * s,
          backgroundColor: color,
          transform: [{ rotate: `${deg}deg` }],
        },
      ]}
    />
  );
  let skirt: React.ReactNode;
  let cap: React.ReactNode;
  if (kind === "HDG") {
    // A white six-pointed star, its cap with the grey triangle.
    skirt = [0, 30, 60].map((d) => square(`st${d}`, d, FCU.knobStar, r * 1.32));
    cap = (
      <>
        {disc("cap", r * 0.62, FCU.knobStar, { borderWidth: Math.max(1, 1.5 * s), borderColor: FCU.knobShade })}
        <Triangle key="tri" s={s} c={c} size={r * 0.62} color={FCU.hdgMark} />
        <Triangle key="triIn" s={s} c={c} size={r * 0.38} color={FCU.knobStar} />
      </>
    );
  } else if (kind === "ALT") {
    // Serrated: four squares turned, its teeth past a disc.
    skirt = (
      <>
        {[0, 22.5, 45, 67.5].map((d) => square(`st${d}`, d, FCU.knob))}
        {disc("body", r * 0.93, FCU.knob)}
      </>
    );
    cap = (
      <>
        {disc("cap", r * 0.66, "#e3e7ea", { borderWidth: Math.max(1, 1.5 * s), borderColor: FCU.knobShade })}
        <View style={[styles.abs, { left: (c - 1.5) * s, top: (c - r * 0.6) * s, width: 3 * s, height: r * 0.3 * s, backgroundColor: FCU.knobGrip }]} />
      </>
    );
  } else {
    skirt = disc("skirt", r, FCU.knobShade, { borderWidth: Math.max(1, 1.5 * s), borderColor: FCU.knobGrip });
    cap = (
      <>
        {disc("grip", r * 0.8, FCU.knobGrip)}
        {disc("cap", r * 0.56, FCU.knob)}
      </>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {disc("shadow", r, FCU.shadow, { transform: [{ translateX: 2 * s }, { translateY: 3 * s }] })}
      {skirt}
      {cap}
      {active && disc("ring", r + 3, "transparent", { borderWidth: Math.max(1.5, 2.5 * s), borderColor: FCU.ring })}
    </View>
  );
}

// A triangle pointing up, centred on (c, c), `size` units high.
function Triangle({ s, c, size, color }: { s: number; c: number; size: number; color: string }) {
  const half = size * 0.58;
  return (
    <View
      style={[
        styles.abs,
        {
          left: (c - half) * s,
          top: (c - size * 0.55) * s,
          width: 0,
          height: 0,
          borderLeftWidth: half * s,
          borderRightWidth: half * s,
          borderBottomWidth: size * s,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: color,
        },
      ]}
    />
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
  abs: {
    position: "absolute",
  },
  lcd: {
    position: "absolute",
    backgroundColor: FCU.lcd,
    borderColor: FCU.lcdEdge,
  },
  zone: {
    position: "absolute",
    overflow: "hidden",
  },
  lcdLabel: {
    position: "absolute",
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
    borderColor: FCU.roundRim,
  },
  pbText: {
    color: FCU.text,
    fontWeight: "700",
    textAlign: "center",
    includeFontPadding: false,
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
