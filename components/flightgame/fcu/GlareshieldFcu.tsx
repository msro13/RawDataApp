// The FCU on the glareshield (fcu/glareshield.ts has the layout and the
// decisions): since 14 Dec 2026 as on the user's photo of an A320 FCU, at
// s points a design unit: one black strip of windows with orange digits,
// the knobs under it in white rings, the pushbuttons, legends, lines and
// screws where the photo has them. Each knob turns from itself and from its
// window: a white ring round the knob, or the window lighter, while a
// finger is on it. What it shows comes from fcu/display.ts; what it does
// goes out through the callbacks. EXPED and METRIC ALT are drawn but do
// nothing yet (the user's choice of 20 Nov 2026).
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import { sameProps } from "@/components/flightgame/pfd/prims";
import { COLORS, FCU, GLARESHIELD } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";

import { detent } from "../haptics";
import type { FcuButton, FcuKnob, FcuView } from "./display";
import {
  ALT_STEPS,
  BUTTONS,
  DIGITS,
  DOT_R,
  DOTS,
  GS_H,
  isEnd,
  KNOB_R,
  KNOBS,
  knobRect,
  LCD,
  LEGENDS,
  MODE_IND,
  PART,
  PART_BUTTONS,
  PART_KNOBS,
  partWidth,
  pbRect,
  RING_R,
  ROUND_BUTTON_R,
  SCREW_R,
  SCREWS,
  SEPARATOR_Y,
  SEPARATORS,
  touchSlop,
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
  // A touch on the panel's empty space, between and round its controls (the
  // zoom, fcu/FcuZoom.tsx): a tap, or a drag across it.
  onBackground?: (e: BackgroundTouch) => void;
};

// A touch on the panel's empty space: `x` across the panel where it began
// (points from its left), `dx` how far it has moved since.
export type BackgroundTouch = { phase: "begin" | "move" | "end" | "tap"; x: number; dx: number };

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
// The square pushbuttons' names and the legends, in design units.
const PB_TEXT = 15;
const LEGEND = 16;
const KNOB_NAMES: Record<GsKnob, string> = { SPD: "Speed", HDG: "Heading", ALT: "Altitude", VS: "Vertical speed" };
const STEP_OF: Record<GsStep, 100 | 1000> = { ALT_100: 100, ALT_1000: 1000 };

function GlareshieldFcu({ part, s, view, ends, altStep, onAltStep, onTurn, onPush, onPull, onPress, onEnd, onBackground }: Props) {
  const x0 = PART[part].x0;
  const X = (x: number) => (x - x0) * s; // a unit across, in points from the panel's left
  const box = (r: Rect) => ({ left: X(r.x), top: r.y * s, width: r.w * s, height: r.h * s });
  const hdgV = !view.trkFpa;
  const lit = (on: boolean) => (on ? 1 : FCU.unlit * 2);
  // The touches round a control reach halfway to its neighbours, and on
  // past the panel's foot.
  const slop = (name: GsButton | GsStep) => {
    const u = touchSlop(part, name);
    const r = name === "ALT_100" || name === "ALT_1000" ? ALT_STEPS[name] : pbRect(name);
    const atFoot = r.y + r.h + u.bottom >= GS_H - 0.5;
    return { top: u.top * s, bottom: u.bottom * s + (atFoot ? 4 : 0), left: u.left * s, right: u.right * s };
  };

  const legend = (key: string, cx: number, cy: number, text: string, size = LEGEND) => {
    const lines = text.split("\n").length;
    return (
      <Text
        key={key}
        pointerEvents="none"
        allowFontScaling={false}
        style={[
          styles.legend,
          { left: X(cx - 50), top: (cy - (size * 1.12 * lines) / 2) * s, width: 100 * s, fontSize: size * s, lineHeight: size * 1.12 * s },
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
    const on = endOn(b) && (!warn || ends.flashOn);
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
          { borderRadius: 5 * s, borderWidth: Math.max(1, 2.5 * s), transform: [{ scale: pressed ? 0.94 : 1 }] },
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
              color: warn ? COLORS.red : COLORS.amber,
              opacity: on ? 1 : 0.25,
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
    if (round) {
      // A black button in a white ring.
      const c = r.w / 2;
      return (
        <Pressable
          key={b}
          onPress={() => {
            detent();
            onPress(b as FcuButton);
          }}
          hitSlop={slop(b)}
          accessibilityRole="button"
          accessibilityLabel={LABELS[b]}
          style={({ pressed }) => [styles.abs, box(r), { transform: [{ scale: pressed ? 0.94 : 1 }] }]}
        >
          <View style={[styles.ring, StyleSheet.absoluteFill, { borderRadius: c * s, borderWidth: Math.max(1, 3 * s) }]} />
          <View
            style={[
              styles.roundFace,
              {
                left: (c - ROUND_BUTTON_R) * s,
                top: (c - ROUND_BUTTON_R) * s,
                width: 2 * ROUND_BUTTON_R * s,
                height: 2 * ROUND_BUTTON_R * s,
                borderRadius: ROUND_BUTTON_R * s,
                borderWidth: Math.max(1, 1.5 * s),
              },
            ]}
          />
        </Pressable>
      );
    }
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
        accessibilityState={{ selected: on }}
        style={({ pressed }) => [
          styles.face,
          box(r),
          { borderRadius: 4 * s, borderWidth: Math.max(1, 2 * s), transform: [{ scale: pressed ? 0.94 : 1 }] },
        ]}
      >
        <View style={{ gap: 2 * s }}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                width: r.w * 0.5 * s,
                height: Math.max(1, 2.2 * s),
                borderRadius: 1,
                backgroundColor: on ? FCU.barOn : FCU.barOff,
              }}
            />
          ))}
        </View>
        {/* Its whole name, as engraved on the aircraft's: smaller rather
            than cut where the phone's font runs wide. */}
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[styles.pbText, { width: (r.w - 6) * s, fontSize: PB_TEXT * s, lineHeight: PB_TEXT * 1.3 * s, marginTop: 3 * s }]}
        >
          {LABELS[b]}
        </Text>
      </Pressable>
    );
  };

  // What a knob's part of the windows shows: its legends, lit by the
  // mode, the digits and the managed dot; the HDG-V/S and TRK-FPA
  // indications where the windows meet.
  const windowFace = (k: GsKnob) => {
    const w = WINDOWS[k];
    const at = (x: number) => (x - w.x) * s;
    let words: [string, number, boolean][];
    let text: string;
    let dot: boolean | null = null;
    let ind: [string, string, number] | null = null;
    switch (k) {
      case "SPD":
        words = [
          ["SPD", 101, !view.spd.mach],
          ["MACH", 133, view.spd.mach],
        ];
        text = view.spd.text;
        dot = view.spd.dot;
        break;
      case "HDG":
        words = [
          ["HDG", 262, hdgV],
          ["TRK", 296, !hdgV],
          ["LAT", 328, true],
        ];
        text = view.hdg.text;
        dot = view.hdg.dot;
        ind = ["HDG", "TRK", MODE_IND.hdgTrk];
        break;
      case "ALT":
        words = [
          ["ALT", 600, true],
          ["LVL/CH", 660, true],
        ];
        text = view.alt.text;
        dot = view.alt.dot;
        ind = ["V/S", "FPA", MODE_IND.vsFpa];
        break;
      case "VS":
        words = [
          ["V/S", 818, hdgV],
          ["FPA", 852, !hdgV],
        ];
        text = view.vs.text;
        break;
    }
    const d = DIGITS[k];
    const label = (t: string, x: number, y: number, on: boolean) => (
      <Text
        key={`${t}${y}`}
        allowFontScaling={false}
        numberOfLines={1}
        style={[styles.lcdLabel, { left: at(x), top: (y - w.y) * s, fontSize: WIN.labelSize * s, lineHeight: WIN.labelSize * 1.2 * s, opacity: lit(on) }]}
      >
        {t}
      </Text>
    );
    return (
      <>
        {words.map(([t, x, on]) => label(t, x, WIN.labelY, on))}
        {ind && (
          <>
            {label(ind[0], ind[2] - 12, WIN.labelY + 12, hdgV)}
            {label(ind[1], ind[2] - 12, WIN.labelY + 28, !hdgV)}
          </>
        )}
        <SevenSeg s={s} x={d.x - w.x} y={WIN.digitY - w.y} text={text} w={d.w} h={d.h} gap={d.gap} />
        {dot !== null && k !== "VS" && (
          <View
            style={{
              position: "absolute",
              left: at(DOTS[k] - DOT_R),
              top: (WIN.digitY - w.y + d.h / 2 - DOT_R) * s,
              width: 2 * DOT_R * s,
              height: 2 * DOT_R * s,
              borderRadius: DOT_R * s,
              backgroundColor: FCU.digit,
              opacity: lit(dot),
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
      <KnobZone key={k} name={KNOB_NAMES[k]} value={value} frame={box(WINDOWS[k])} slop={{ top: 4, bottom: 2, left: 2, right: 2 }} {...handlers}>
        {(active) => (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: active ? FCU.lcdActive : "transparent" }]}>
            {windowFace(k)}
          </View>
        )}
      </KnobZone>,
      <KnobZone key={`${k}_KNOB`} frame={box(knobRect(k))} slop={{ top: 2, bottom: 2, left: 4, right: 4 }} {...handlers}>
        {(active) => <Knob kind={k} s={s} active={active} />}
      </KnobZone>,
    ];
  });

  return (
    <View style={[styles.panel, PANEL_FACE, { width: partWidth(part) * s, height: GS_H * s, borderRadius: 6 * s }]}>
      {/* Under everything: the empty space's touches. */}
      {onBackground && <PanelBackground onTouch={onBackground} />}
      {/* The panel's lit top edge. */}
      <View pointerEvents="none" style={[styles.sheen, { left: 6 * s, right: 6 * s }]} />
      {SCREWS.map((sc) => (
        <Screw key={`${sc.cx}`} s={s} cx={X(sc.cx)} cy={sc.cy * s} />
      ))}
      {/* The windows' black strip, meeting in the middle. */}
      {[LCD.left, LCD.right].map((r) => (
        <View key={r.x} pointerEvents="none" style={[styles.lcd, box(r), { borderRadius: 4 * s, borderWidth: Math.max(1, 2 * s) }]} />
      ))}
      {/* The white lines either side of the middle. */}
      {SEPARATORS.map((x) => (
        <View
          key={x}
          pointerEvents="none"
          style={[styles.line, { left: X(x) - Math.max(1, 1.5 * s), top: SEPARATOR_Y.y0 * s, width: Math.max(1, 3 * s), height: (SEPARATOR_Y.y1 - SEPARATOR_Y.y0) * s }]}
        />
      ))}
      {LEGENDS.map((l) => legend(l.text, l.cx, l.cy, l.text, l.size))}
      <VsArrows s={s} cx={X(KNOBS.VS.cx)} cy={KNOBS.VS.cy * s} />
      {knobs}
      {PART_BUTTONS[part].map(button)}
      {/* The altitude's steps over its knob: a tap picks one. */}
      {(Object.keys(ALT_STEPS) as GsStep[]).map((st) => {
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
                  opacity: altStep === step ? 1 : 0.55,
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

// The panel's empty space, under its controls: a touch that stays put is a
// tap, one that moves a drag (the knobs' and pushbuttons' own touches lie
// over it).
const TAP_PT = 6;
function PanelBackground({ onTouch }: { onTouch: (e: BackgroundTouch) => void }) {
  const latest = React.useRef(onTouch);
  React.useEffect(() => {
    latest.current = onTouch;
  });
  const g = React.useRef({ x: 0, moved: false });
  const pan = usePanGesture(
    React.useMemo(
      () => ({
        runOnJS: true,
        minDistance: 0,
        onBegin: (e: { x: number }) => {
          g.current = { x: e.x, moved: false };
          latest.current({ phase: "begin", x: e.x, dx: 0 });
        },
        onUpdate: (e: { translationX: number; translationY: number }) => {
          if (!g.current.moved && Math.hypot(e.translationX, e.translationY) < TAP_PT) return;
          g.current.moved = true;
          latest.current({ phase: "move", x: g.current.x, dx: e.translationX });
        },
        onDeactivate: (e: { translationX: number }) => {
          latest.current({ phase: g.current.moved ? "end" : "tap", x: g.current.x, dx: e.translationX });
        },
      }),
      []
    )
  );
  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill} />
    </GestureDetector>
  );
}

// A knob's touches, on its window or on the knob: the gesture is the
// zone's; `children` draws it, lighter while a finger is on it. The
// window's is the one VoiceOver finds.
function KnobZone({
  name,
  value,
  frame,
  slop,
  onTurn,
  onPush,
  onPull,
  children,
}: {
  name?: string;
  value?: string;
  frame: { left: number; top: number; width: number; height: number };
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
        style={[styles.abs, frame]}
      >
        {children(active)}
      </View>
    </GestureDetector>
  );
}

// A knob in its square (knobRect), as on the photo: a white ring round it;
// the speed and V/S knobs a light grey cap with a knurled rim; the heading
// knob's cap scalloped, its blue triangle pointing down; the altitude knob
// dark and serrated with a small light cap, ticks toward 100 and 1000. The
// ring brighter while a finger turns it. The engine failure practice draws
// its speed knob with it too (components/efato/SpeedKnob.tsx).
export function Knob({ kind, s, active }: { kind: GsKnob; s: number; active: boolean }) {
  const c = RING_R; // the square's centre, in units from its corner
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
  const square = (key: string, deg: number, color: string, side: number, round = 2) => (
    <View
      key={key}
      style={[
        styles.abs,
        {
          left: (c - side / 2) * s,
          top: (c - side / 2) * s,
          width: side * s,
          height: side * s,
          borderRadius: round * s,
          backgroundColor: color,
          transform: [{ rotate: `${deg}deg` }],
        },
      ]}
    />
  );
  // A tick on the ring toward 100 or 1000: a short bar turned about the
  // knob's centre.
  const tick = (key: string, deg: number) => (
    <View key={key} style={[styles.abs, { left: (c - 1.5) * s, top: -8 * s, width: 3 * s, height: (2 * c + 16) * s, transform: [{ rotate: `${deg}deg` }] }]}>
      <View style={{ width: 3 * s, height: 7 * s, backgroundColor: FCU.knobRing }} />
    </View>
  );
  const r = KNOB_R;
  let body: React.ReactNode;
  if (kind === "HDG") {
    body = (
      <>
        {[0, 30, 60].map((d) => square(`sc${d}`, d, FCU.knob, r * 1.48, r * 0.3))}
        {disc("body", r * 0.92, FCU.knob)}
        {disc("cap", r * 0.74, FCU.knobCap)}
        <TriangleOutline key="tri" s={s} c={c} side={r * 1.0} stroke={3.5} color={FCU.hdgMark} />
      </>
    );
  } else if (kind === "ALT") {
    const skirt = r * 1.12;
    body = (
      <>
        {[0, 22.5, 45, 67.5].map((d) => square(`st${d}`, d, FCU.knobDark, skirt * Math.SQRT2))}
        {disc("skirt", skirt * 0.93, FCU.knobDark)}
        {[0, 45].map((d) => square(`cp${d}`, d, FCU.knob, r * 1.05, r * 0.3))}
        {disc("cap", r * 0.62, FCU.knobCap)}
      </>
    );
  } else {
    body = (
      <>
        {disc("rim", r, FCU.knob, { borderWidth: Math.max(1, 3 * s), borderColor: FCU.knobShade, borderStyle: "dotted" })}
        {disc("cap", r * 0.72, FCU.knobCap)}
      </>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {kind === "ALT" && (
        <>
          {tick("t100", -40)}
          {tick("t1000", 40)}
        </>
      )}
      {disc("ring", RING_R - 1.5, "transparent", { borderWidth: Math.max(1, 3 * s), borderColor: active ? FCU.ring : FCU.knobRing })}
      {disc("shadow", r, FCU.shadow, { transform: [{ translateX: 2 * s }, { translateY: 3 * s }] })}
      {body}
      {active && disc("glow", RING_R - 1.5, "rgba(255, 255, 255, 0.14)")}
    </View>
  );
}

// V/S's arrows round the left of its ring, toward UP and DN.
function VsArrows({ s, cx, cy }: { s: number; cx: number; cy: number }) {
  const R = RING_R + 10;
  const w = Math.max(1, 3 * s);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.abs,
          {
            left: cx - R * s,
            top: cy - R * s,
            width: 2 * R * s,
            height: 2 * R * s,
            borderRadius: R * s,
            borderLeftWidth: w,
            borderColor: "transparent",
            borderLeftColor: FCU.legend,
          },
        ]}
      />
      <Triangle s={s} c={0} size={9} color={FCU.legend} at={{ left: cx - 0.6 * R * s, top: cy - 0.86 * R * s, deg: -130 }} />
      <Triangle s={s} c={0} size={9} color={FCU.legend} at={{ left: cx - 0.6 * R * s, top: cy + 0.86 * R * s, deg: -50 }} />
    </View>
  );
}

// A triangle's outline pointing down, its centroid on (c, c), in units:
// three bars, each turned about its middle.
function TriangleOutline({ s, c, side, stroke, color }: { s: number; c: number; side: number; stroke: number; color: string }) {
  const ri = side / (2 * Math.sqrt(3)); // from the centroid to each side
  return (
    <>
      {[-90, 30, 150].map((deg) => {
        const a = (deg * Math.PI) / 180;
        const mx = c + ri * Math.cos(a);
        const my = c + ri * Math.sin(a);
        const len = side + stroke * 0.6;
        return (
          <View
            key={deg}
            style={[
              styles.abs,
              {
                left: (mx - len / 2) * s,
                top: (my - stroke / 2) * s,
                width: len * s,
                height: stroke * s,
                borderRadius: (stroke / 2) * s,
                backgroundColor: color,
                transform: [{ rotate: `${deg + 90}deg` }],
              },
            ]}
          />
        );
      })}
    </>
  );
}

// A screw: a disc with its slot.
function Screw({ s, cx, cy }: { s: number; cx: number; cy: number }) {
  const r = SCREW_R * s;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.abs,
        {
          left: cx - r,
          top: cy - r,
          width: 2 * r,
          height: 2 * r,
          borderRadius: r,
          backgroundColor: FCU.screw,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: FCU.screwSlot,
          alignItems: "center",
          justifyContent: "center",
        },
      ]}
    >
      <View style={{ width: 2 * r, height: Math.max(1, 2.5 * s), backgroundColor: FCU.screwSlot, transform: [{ rotate: "-40deg" }] }} />
    </View>
  );
}

// A triangle pointing down, centred on (c, c) in units, `size` units high;
// or centred at `at` (points) and turned.
function Triangle({ s, c, size, color, at }: { s: number; c: number; size: number; color: string; at?: { left: number; top: number; deg: number } }) {
  const half = size * 0.58;
  return (
    <View
      style={[
        styles.abs,
        {
          left: at ? at.left - half * s : (c - half) * s,
          top: at ? at.top - (size / 2) * s : (c - size / 3) * s,
          width: 0,
          height: 0,
          borderLeftWidth: half * s,
          borderRightWidth: half * s,
          borderTopWidth: size * s,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderTopColor: color,
          transform: at ? [{ rotate: `${at.deg}deg` }] : undefined,
        },
      ]}
    />
  );
}

// The panel lit from above (21 Dec 2026, the three-dimensional cockpit).
const PANEL_FACE = gradient(`linear-gradient(180deg, ${FCU.panelTop} 0%, ${FCU.panel} 55%, ${FCU.panelEdge} 100%)`);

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
  line: {
    position: "absolute",
    backgroundColor: FCU.line,
  },
  ring: {
    borderColor: FCU.knobRing,
  },
  roundFace: {
    position: "absolute",
    backgroundColor: FCU.roundFace,
    borderColor: "rgba(255, 255, 255, 0.12)",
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
    fontWeight: "700",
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
  pbText: {
    color: FCU.text,
    fontWeight: "600",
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
    fontWeight: "700",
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
