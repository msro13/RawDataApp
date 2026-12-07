// Under the game's ND, the part of the A320's EFIS control panel it uses,
// drawn as on the aircraft (decided 15 Nov 2026, from the user's photos):
// the ND mode knob (ROSE LS, ROSE NAV, ARC) and the range knob (2.5 to
// 40 NM), light grey knobs on the glareshield's blue-grey with the cream
// arc of their positions and white legends; between them the FD and LS
// pushbuttons, three bars over the legend, light green when on. Only the
// positions the game's ND draws are there (the user's choice), at the
// aircraft's angles (LS and ARC where they are, VOR and PLAN left out;
// the range's five over the aircraft's ten-to-160 sweep). A tap on a knob
// turns it to the next position, a tap on a legend turns it there. (AP1 and
// A/THR sat under FD and LS from 19 Nov 2026 until the game had its FCU,
// now on the glareshield, fcu/GlareshieldFcu.tsx.) After the buttons, `children` (the game's buttons in
// landscape, where there is no top bar).
import React, { useEffect } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { EFIS } from "@/components/flightgame/theme";

import { detent } from "../haptics";
import {
  ARC_R,
  ARC_W,
  BUTTON_GAP,
  efisLayout,
  FONT,
  knobExtent,
  LEADER,
  PAD_X,
  polar,
  pushButtonW,
  ROSE_AT,
  ROSE_FROM,
  ROSE_LABEL_R,
  ROSE_R,
  ROSE_TICK,
  ROSE_TO,
  textW,
  TICK,
  type Pt,
} from "./efisLayout";

const KNOB_ART = require("@/assets/efis/knob.png");

// Degrees from straight up, clockwise.
const MODE_ANGLES = [-90, 0, 45];
const RANGE_ANGLES = [-90, -45, 0, 45, 90];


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

function Knob<T>({ size: d, title, positions, angles, value, label, onChange, rose }: KnobProps<T>) {
  const at = Math.max(0, positions.indexOf(value));
  const target = angles[at];
  const turn = useSharedValue(target);
  useEffect(() => {
    turn.set(withTiming(target, { duration: 140 }));
  }, [target, turn]);
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  const { boxes, left, top, width, height } = knobExtent(d, positions.map(label), angles, rose !== undefined);
  const roseFont = FONT * d * 0.92;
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
    <View style={{ width, height }}>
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
        // At least 44 pt to touch, whatever the knob's drawn size (1 Dec
        // 2026, the design critique's batch C, finding 3).
        hitSlop={Math.max(0, Math.ceil((MIN_TOUCH - d) / 2))}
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

// The least a control is to touch, points.
const MIN_TOUCH = 44;

// An EFIS pushbutton: a black face, three bars (light green when on) over
// its legend.
function PushButton({ label, on, height: h, onPress }: { label: string; on: boolean; height: number; onPress: () => void }) {
  const w = pushButtonW(h);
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
  width,
  buttonsOptional = false,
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
  children?: React.ReactNode;
  // The panel's width: the knobs fit it (efisLayout).
  width: number;
  // FD and LS may be left out where they do not fit (they are elsewhere).
  buttonsOptional?: boolean;
}) {
  // The knob with its arc, legends and the ROSE bracket over them fills
  // the height, the knobs and the pushbuttons the width (efisLayout).
  const rose = (["LS", "NAV"] as const).map((m) => modes.indexOf(m as unknown as M));
  const modeAngles = modes.map((_, i) => MODE_ANGLES[i] ?? MODE_ANGLES[MODE_ANGLES.length - 1]);
  const rangeAngles = ranges.map((_, i) =>
    ranges.length === RANGE_ANGLES.length ? RANGE_ANGLES[i] : -90 + (180 * i) / Math.max(1, ranges.length - 1)
  );
  const { d, pb, buttons } = efisLayout(width, height, modes.map(modeLabel), modeAngles, ranges.map(String), rangeAngles, buttonsOptional);
  return (
    <View style={[styles.panel, { width, height }]}>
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
      <View style={[styles.middle, { marginBottom: 3 + d / 2 - pb / 2 }]}>
        {buttons && (
          <View style={styles.buttons}>
            <PushButton label="FD" on={fdOn} height={pb} onPress={onFd} />
            <PushButton label="LS" on={lsOn} height={pb} onPress={onLs} />
          </View>
        )}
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

const styles = StyleSheet.create({
  panel: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: PAD_X,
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
    gap: BUTTON_GAP,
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
