// Under the game's ND, the part of the A320's EFIS control panel it uses:
// the ND mode knob (LS, NAV, ARC: ROSE LS, ROSE NAV and ARC) and the range
// knob (10, 20, 40 NM). A tap on a knob turns it to the next position, a
// tap on a position's legend turns it there. Between them, `children`
// (the game's buttons in landscape, where there is no top bar).
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { PFD_FONT_BOLD, UI } from "@/components/flightgame/theme";
import { POSTER_PLATE } from "@/components/flightgame/controls/PosterPart";

// Between two positions of a knob, the positions spread over at most
// SWEEP_DEG.
const SPREAD_DEG = 50;
const SWEEP_DEG = 170;
const REACH = 1.25; // from the knob's centre to its legends, in diameters

type KnobProps<T> = {
  size: number; // the knob's diameter
  title: string;
  positions: readonly T[];
  value: T;
  label: (v: T) => string;
  onChange: (v: T) => void;
};

function Knob<T>({ size, title, positions, value, label, onChange }: KnobProps<T>) {
  const at = Math.max(0, positions.indexOf(value));
  const spread = Math.min(SPREAD_DEG, SWEEP_DEG / Math.max(1, positions.length - 1));
  const angle = (i: number) => (i - (positions.length - 1) / 2) * spread;
  const reach = size * REACH;
  // No wider than the gap between two legends.
  const legendW = Math.min(0.9 * size, 1.9 * reach * Math.sin(((spread / 2) * Math.PI) / 180));
  const box = 2 * reach + 2 * size; // wide enough for the outer legends
  const set = (v: T) => {
    if (v === value) return;
    Haptics.selectionAsync().catch(() => {});
    onChange(v);
  };
  const cy = reach + size * 0.3; // the knob's centre, from the top
  return (
    <View style={{ width: box, height: cy + size / 2 + 2 }}>
      {positions.map((p, i) => {
        const a = (angle(i) * Math.PI) / 180;
        const x = box / 2 + reach * Math.sin(a);
        const y = cy - reach * Math.cos(a);
        return (
          <Pressable
            key={String(p)}
            onPress={() => set(p)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${title} ${label(p)}`}
            accessibilityState={{ selected: i === at }}
            style={[styles.legend, { left: x - legendW / 2, top: y - size * 0.22, width: legendW, height: size * 0.44 }]}
          >
            <Text style={[styles.legendText, { fontSize: size * 0.3 }, i === at && styles.legendOn]}>{label(p)}</Text>
          </Pressable>
        );
      })}
      <Pressable
        onPress={() => set(positions[(at + 1) % positions.length])}
        accessibilityRole="adjustable"
        accessibilityLabel={`${title}: ${label(value)}`}
        style={({ pressed }) => [
          styles.knob,
          { left: box / 2 - size / 2, top: cy - size / 2, width: size, height: size, borderRadius: size / 2 },
          pressed && styles.knobPressed,
        ]}
      >
        {/* The index, turned to the position. */}
        <View style={[styles.index, { width: size, height: size, transform: [{ rotate: `${angle(at)}deg` }] }]}>
          <View style={[styles.indexLine, { height: size * 0.38, marginTop: size * 0.06 }]} />
        </View>
      </Pressable>
      <Text style={[styles.title, { top: cy + size / 2 - size * 0.32, left: 0, width: box / 2 - size / 2 - 4, fontSize: size * 0.24 }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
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
  children?: React.ReactNode;
}) {
  // The knob and its legends above it fill the height.
  const size = Math.round(Math.max(24, Math.min(44, (height - 4) / (REACH + 0.8))));
  return (
    <View style={[styles.panel, { height }]}>
      <Knob size={size} title="ND" positions={modes} value={mode} label={modeLabel} onChange={onMode} />
      <View style={styles.middle}>{children}</View>
      <Knob size={size} title="NM" positions={ranges} value={rangeNm} label={String} onChange={onRange} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingBottom: 3,
    backgroundColor: POSTER_PLATE,
    borderTopWidth: 1,
    borderTopColor: UI.knobEdge,
  },
  middle: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  legend: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  legendText: {
    fontFamily: PFD_FONT_BOLD,
    color: UI.text,
    opacity: 0.7,
  },
  legendOn: {
    opacity: 1,
  },
  knob: {
    position: "absolute",
    backgroundColor: UI.knob,
    borderWidth: 2,
    borderColor: UI.knobEdge,
    overflow: "hidden",
  },
  knobPressed: {
    backgroundColor: UI.edge,
  },
  index: {
    position: "absolute",
    left: -2,
    top: -2,
    alignItems: "center",
  },
  indexLine: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: UI.text,
  },
  title: {
    position: "absolute",
    fontFamily: PFD_FONT_BOLD,
    color: UI.text,
    opacity: 0.6,
    textAlign: "right",
  },
});
