// The part of the A320's EFIS control panel the game's ND uses, drawn as on
// the aircraft (decided 15 Nov 2026, from the user's photos): the ND mode
// knob (ROSE LS, ROSE NAV, ARC) and the range knob (2.5 to 40 NM), light
// grey knobs on the glareshield's blue-grey with the cream arc of their
// positions and white legends. Only the positions the game's ND draws are
// there (the user's choice), at the aircraft's angles (efisLayout.ts). A
// tap on a knob turns it to the next position, a tap on a legend turns it
// there. Under the ND, side by side; in an iPad's landscape one over the
// other left of the displays (`stacked`, 14 Dec 2026, the user). The FD and
// LS pushbuttons stood between the knobs until the user crossed them out
// (14 Dec 2026): they are at the FCU's ends (fcu/glareshield.ts).
import React, { useEffect } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { EFIS } from "@/components/flightgame/theme";

import { detent } from "../haptics";
import {
  ARC_R,
  ARC_W,
  efisLayout,
  FONT,
  knobExtent,
  LEADER,
  MIN_GAP,
  modeAngles as modeAnglesFor,
  PAD_X,
  PAD_Y,
  polar,
  rangeAngles as rangeAnglesFor,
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

export default function EfisPanel<M extends string>({
  width,
  height,
  stacked = false,
  modes,
  mode,
  modeLabel,
  onMode,
  ranges,
  rangeNm,
  onRange,
}: {
  // The panel's size: the knobs fit it (efisLayout).
  width: number;
  height: number;
  // The mode knob over the range knob, rather than side by side.
  stacked?: boolean;
  modes: readonly M[];
  mode: M;
  modeLabel: (m: M) => string;
  onMode: (m: M) => void;
  ranges: readonly number[];
  rangeNm: number;
  onRange: (r: number) => void;
}) {
  const rose = (["LS", "NAV"] as const).map((m) => modes.indexOf(m as unknown as M));
  const modeAngles = modeAnglesFor(modes.length);
  const rangeAngles = rangeAnglesFor(ranges.length);
  const { d } = efisLayout(
    width,
    height,
    { modeLabels: modes.map(modeLabel), modeAngles, rangeLabels: ranges.map(String), rangeAngles },
    stacked
  );
  return (
    <View style={[stacked ? styles.column : styles.panel, { width, height }]}>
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
  // Stacked: the knobs centred in the column, MIN_GAP apart at least.
  column: {
    alignItems: "center",
    justifyContent: "space-evenly",
    gap: MIN_GAP,
    paddingHorizontal: PAD_X,
    paddingVertical: PAD_Y,
    backgroundColor: EFIS.panel,
  },
  legend: {
    position: "absolute",
    color: EFIS.legend,
    fontWeight: "700",
    textAlign: "center",
    includeFontPadding: false,
  },
});
