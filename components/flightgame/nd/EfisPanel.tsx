// Under the game's ND, the part of the A320's EFIS control panel it uses,
// drawn as on the aircraft (decided 15 Nov 2026, from the user's photos):
// the ND mode knob (ROSE LS, ROSE NAV, ARC) and the range knob (2.5 to
// 40 NM), light grey knobs on the glareshield's blue-grey with the cream
// arc of their positions and white legends; between them the FD and LS
// pushbuttons, three bars over the legend, light green when on. Only the
// positions the game's ND draws are there (the user's choice), at the
// aircraft's angles (LS and ARC where they are, VOR and PLAN left out;
// the range's five over the aircraft's ten-to-160 sweep). A tap on a knob
// turns it to the next position, a tap on a legend turns it there. Under
// FD and LS, when given, two of the FCU's pushbuttons, the game having no
// FCU: AP1 and A/THR (decided 19 Nov 2026, the user: the W/S AHEAD
// precautions ask for the AP and the A/THR). After the buttons, `children`
// (the game's buttons in landscape, where there is no top bar).
import React, { useEffect } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { EFIS } from "@/components/flightgame/theme";

import { detent } from "../haptics";

const KNOB_ART = require("@/assets/efis/knob.png");

// Degrees from straight up, clockwise.
const MODE_ANGLES = [-90, 0, 45];
const RANGE_ANGLES = [-90, -45, 0, 45, 90];

// In knob diameters: the arc's radius and width, the legends' radius, the
// leader lines out to the legends level with the knob's centre, the font.
const ARC_R = 0.56;
const ARC_W = 0.07;
const LEGEND_R = 0.86;
const LEADER = 0.15;
const FONT = 0.31;
const TICK = 0.1;
// ROSE where VOR would be, on the legends' circle a little out; its
// bracket over it from above LS to above NAV, with a tick down at each end.
const ROSE_AT = -48;
const ROSE_LABEL_R = 0.97;
const ROSE_R = 1.16;
const ROSE_FROM = -75;
const ROSE_TO = -8;
const ROSE_TICK = 0.1;

type Pt = { x: number; y: number };
const polar = (r: number, deg: number): Pt => ({
  x: r * Math.sin((deg * Math.PI) / 180),
  y: -r * Math.cos((deg * Math.PI) / 180),
});
const textW = (text: string, font: number) => (text.length * 0.66 + 0.3) * font;

// An arc of short straight pieces, each turned along it.
function Arc({ o, r, from, to, width, color }: { o: Pt; r: number; from: number; to: number; width: number; color: string }) {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 5));
  const step = (to - from) / n;
  const len = 2 * r * Math.sin((Math.abs(step) * Math.PI) / 360) + 0.8;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = from + step * (i + 0.5);
        const p = polar(r, a);
        return (
          <View
            key={i}
            pointerEvents="none"
            style={{
              position: "absolute",
              left: o.x + p.x - len / 2,
              top: o.y + p.y - width / 2,
              width: len,
              height: width,
              backgroundColor: color,
              transform: [{ rotate: `${a}deg` }],
            }}
          />
        );
      })}
    </>
  );
}

// A straight line from a to b.
function Line({ a, b, width, color }: { a: Pt; b: Pt; width: number; color: string }) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: (a.x + b.x) / 2 - len / 2,
        top: (a.y + b.y) / 2 - width / 2,
        width: len,
        height: width,
        backgroundColor: color,
        transform: [{ rotate: `${deg}deg` }],
      }}
    />
  );
}

type KnobProps<T> = {
  size: number; // the knob's diameter
  title: string;
  positions: readonly T[];
  angles: readonly number[];
  value: T;
  label: (v: T) => string;
  onChange: (v: T) => void;
  rose?: readonly [number, number]; // the positions the ROSE bracket spans
};

// Where each legend sits, centred on the knob: level with the centre at
// ±90° (after a leader line), else on the legends' circle.
function legendBox(angle: number, text: string, d: number) {
  const font = FONT * d;
  const w = textW(text, font);
  if (Math.abs(Math.abs(angle) - 90) < 1) {
    const x0 = (ARC_R + LEADER + 0.05) * d;
    return { x: angle < 0 ? -x0 - w : x0, y: -font * 0.62, w, h: font * 1.24 };
  }
  const p = polar(LEGEND_R * d, angle);
  return { x: p.x - w / 2, y: p.y - font * 0.62, w, h: font * 1.24 };
}

function Knob<T>({ size: d, title, positions, angles, value, label, onChange, rose }: KnobProps<T>) {
  const at = Math.max(0, positions.indexOf(value));
  const target = angles[at];
  const turn = useSharedValue(target);
  useEffect(() => {
    turn.set(withTiming(target, { duration: 140 }));
  }, [target, turn]);
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  const boxes = positions.map((p, i) => legendBox(angles[i], label(p), d));
  const roseFont = FONT * d * 0.92;
  // The view's extent around the knob's centre.
  const xs = boxes.flatMap((b) => [b.x, b.x + b.w]).concat([-d / 2, d / 2]);
  const ys = boxes.flatMap((b) => [b.y, b.y + b.h]).concat([-d / 2, d / 2 + 2]);
  if (rose) {
    xs.push(polar(ROSE_R * d, ROSE_FROM).x - 2);
    ys.push(polar(ROSE_R * d, ROSE_TO).y - 2);
  }
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const o = { x: -left, y: -top }; // the knob's centre in the view
  const set = (v: T) => {
    if (v === value) return;
    detent();
    onChange(v);
  };
  const arcW = ARC_W * d;
  const arcR = ARC_R * d;
  const first = angles[0];
  const last = angles[angles.length - 1];
  return (
    <View style={{ width: Math.max(...xs) - left, height: Math.max(...ys) - top }}>
      {/* The arc, ticks at the positions on it, leaders to the side ones. */}
      <Arc o={o} r={arcR} from={first} to={last} width={arcW} color={EFIS.arc} />
      {angles.map((a, i) => {
        const side = Math.abs(Math.abs(a) - 90) < 1;
        const from = polar(arcR, a);
        const to = polar(arcR + (side ? LEADER * d : TICK * d), a);
        return (
          <Line
            key={`t${i}`}
            a={{ x: o.x + from.x, y: o.y + from.y }}
            b={{ x: o.x + to.x, y: o.y + to.y }}
            width={side ? arcW : arcW * 0.75}
            color={EFIS.arc}
          />
        );
      })}
      {rose && (
        <>
          <Arc o={o} r={ROSE_R * d} from={ROSE_FROM} to={ROSE_TO} width={1.4} color={EFIS.legend} />
          {[ROSE_FROM, ROSE_TO].map((a, i) => {
            const p = polar(ROSE_R * d, a);
            return (
              <Line
                key={`r${i}`}
                a={{ x: o.x + p.x, y: o.y + p.y }}
                b={{ x: o.x + p.x, y: o.y + p.y + ROSE_TICK * d }}
                width={1.4}
                color={EFIS.legend}
              />
            );
          })}
          {(() => {
            const p = polar(ROSE_LABEL_R * d, ROSE_AT);
            const w = textW("ROSE", roseFont);
            return (
              <Text
                style={[
                  styles.legend,
                  { left: o.x + p.x - w / 2, top: o.y + p.y - roseFont * 0.62, width: w, fontSize: roseFont, lineHeight: roseFont * 1.24 },
                ]}
                numberOfLines={1}
              >
                ROSE
              </Text>
            );
          })()}
        </>
      )}
      {positions.map((p, i) => {
        const b = boxes[i];
        return (
          <Pressable
            key={String(p)}
            onPress={() => set(p)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${title} ${label(p)}`}
            accessibilityState={{ selected: i === at }}
            style={{ position: "absolute", left: o.x + b.x, top: o.y + b.y, width: b.w, height: b.h }}
          >
            <Text style={[styles.legend, { fontSize: FONT * d, lineHeight: b.h, width: b.w }]} numberOfLines={1}>
              {label(p)}
            </Text>
          </Pressable>
        );
      })}
      <Pressable
        onPress={() => set(positions[(at + 1) % positions.length])}
        accessibilityRole="adjustable"
        accessibilityLabel={`${title}: ${label(value)}`}
        style={{ position: "absolute", left: o.x - d / 2, top: o.y - d / 2, width: d, height: d, borderRadius: d / 2 }}
      >
        <Animated.View style={[{ width: d, height: d }, knobStyle]}>
          <Image source={KNOB_ART} style={{ width: d, height: d }} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

// An EFIS pushbutton: a black face, three bars (light green when on) over
// its legend.
function PushButton({ label, on, height: h, onPress }: { label: string; on: boolean; height: number; onPress: () => void }) {
  const w = Math.round(h * 1.35);
  return (
    <Pressable
      onPress={() => {
        detent();
        onPress();
      }}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      style={({ pressed }) => [
        styles.face,
        { width: w, height: h, borderRadius: h * 0.16, transform: [{ scale: pressed ? 0.96 : 1 }] },
      ]}
    >
      <View style={{ marginTop: h * 0.14, gap: h * 0.055 }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{ width: w * 0.5, height: Math.max(1.5, h * 0.055), borderRadius: 1, backgroundColor: on ? EFIS.barOn : EFIS.barOff }}
          />
        ))}
      </View>
      <Text style={[styles.pbLabel, { fontSize: h * 0.32, lineHeight: h * 0.4, marginTop: h * 0.05 }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function EfisPanel<M extends string>({
  height,
  modes,
  mode,
  modeLabel,
  onMode,
  ranges,
  rangeNm,
  onRange,
  fdOn,
  onFd,
  lsOn,
  onLs,
  apOn,
  onAp,
  athrOn,
  onAthr,
  children,
}: {
  height: number;
  modes: readonly M[];
  mode: M;
  modeLabel: (m: M) => string;
  onMode: (m: M) => void;
  ranges: readonly number[];
  rangeNm: number;
  onRange: (r: number) => void;
  fdOn: boolean;
  onFd: () => void;
  lsOn: boolean;
  onLs: () => void;
  apOn?: boolean;
  onAp?: () => void;
  athrOn?: boolean;
  onAthr?: () => void;
  children?: React.ReactNode;
}) {
  // The knob with its arc, legends and the ROSE bracket over them fills
  // the height.
  const d = Math.round(Math.max(22, Math.min(46, (height - 5) / 1.72)));
  // With the FCU's buttons, two rows of them in the height.
  const fcu = onAp !== undefined && onAthr !== undefined;
  const pb = fcu
    ? Math.round(Math.min(d * 0.82, (height - 3 - 2 - ROW_GAP) / 2))
    : Math.round(Math.min(d * 0.95, height * 0.55));
  const block = fcu ? 2 * pb + ROW_GAP : pb;
  const rose = (["LS", "NAV"] as const).map((m) => modes.indexOf(m as unknown as M));
  const modeAngles = modes.map((_, i) => MODE_ANGLES[i] ?? MODE_ANGLES[MODE_ANGLES.length - 1]);
  const rangeAngles = ranges.map((_, i) =>
    ranges.length === RANGE_ANGLES.length ? RANGE_ANGLES[i] : -90 + (180 * i) / Math.max(1, ranges.length - 1)
  );
  return (
    <View style={[styles.panel, { height }]}>
      <Knob
        size={d}
        title="ND mode"
        positions={modes}
        angles={modeAngles}
        value={mode}
        label={modeLabel}
        onChange={onMode}
        rose={rose[0] >= 0 && rose[1] >= 0 ? (rose as [number, number]) : undefined}
      />
      {/* The pushbuttons level with the knobs' centres. */}
      <View style={[styles.middle, { marginBottom: Math.max(0, 3 + d / 2 - block / 2) }]}>
        <View style={{ gap: ROW_GAP }}>
          <View style={styles.buttons}>
            <PushButton label="FD" on={fdOn} height={pb} onPress={onFd} />
            <PushButton label="LS" on={lsOn} height={pb} onPress={onLs} />
          </View>
          {fcu && (
            <View style={styles.buttons}>
              <PushButton label="AP1" on={apOn ?? false} height={pb} onPress={onAp} />
              <PushButton label="A/THR" on={athrOn ?? false} height={pb} onPress={onAthr} />
            </View>
          )}
        </View>
        {children}
      </View>
      <Knob
        size={d}
        title="ND range"
        positions={ranges}
        angles={rangeAngles}
        value={rangeNm}
        label={String}
        onChange={onRange}
      />
    </View>
  );
}

// Between the two rows of pushbuttons.
const ROW_GAP = 5;

const styles = StyleSheet.create({
  panel: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingBottom: 3,
    backgroundColor: EFIS.panel,
  },
  middle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttons: {
    flexDirection: "row",
    gap: 8,
  },
  legend: {
    position: "absolute",
    color: EFIS.legend,
    fontWeight: "700",
    textAlign: "center",
    includeFontPadding: false,
  },
  face: {
    alignItems: "center",
    backgroundColor: EFIS.face,
    borderWidth: 1.5,
    borderColor: EFIS.faceEdge,
  },
  pbLabel: {
    color: EFIS.legend,
    fontWeight: "700",
    includeFontPadding: false,
  },
});
