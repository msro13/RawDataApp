// Drawing parts shared by the speedbrake and flaps levers: a brushed-metal
// plate with a ribbed slot, white ladder markings beside it and a black knob
// on a short stem.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { INSET, KNOB, MARKING, METAL, PEDESTAL, ROD, SHADOW } from "./pedestal";

type Mark = { y: number; label: string };

type PlateProps = {
  width: number;
  height: number;
  slotX: number; // slot centre, px
  slotW: number;
  top: number; // first and last positions, px
  bottom: number;
  marks: Mark[];
  font: number;
  labels: "left" | "right" | "both";
  title: string[];
  titleTop: number;
  children?: React.ReactNode;
};

// Ladder geometry around a slot: rails this far from the slot's edges, ticks
// of this length outside them, and the labels this far beyond the ticks.
export const LADDER_GAP = 2.5;
export const TICK_LEN = 4.5;
export const LABEL_GAP = 2;
// Room beside the slot centre taken by the slot, ladder and label gap.
export const ladderReach = (slotW: number) => slotW / 2 + LADDER_GAP + TICK_LEN + LABEL_GAP;
// Width of a label, for its font size (a bold "FULL" is about 2.5 em).
export const labelWidth = (text: string, font: number) => text.length * font * 0.66;

// The plate with its slot, ladder and markings; the knob goes in children.
export function LadderPlate({
  width: W,
  height: H,
  slotX,
  slotW,
  top,
  bottom,
  marks,
  font,
  labels,
  title,
  titleTop,
  children,
}: PlateProps) {
  const slotTop = top - Math.max(6, 0.04 * H);
  const slotBottom = bottom + Math.max(6, 0.04 * H);
  const ribs: React.ReactNode[] = [];
  for (let y = 3; y < slotBottom - slotTop - 2; y += 3.4) {
    ribs.push(<View key={y} style={[styles.rib, { top: y }]} />);
  }
  const ladderL = slotX - slotW / 2 - LADDER_GAP;
  const ladderR = slotX + slotW / 2 + LADDER_GAP;
  const reach = ladderReach(slotW);
  return (
    <View style={[styles.plate, METAL, { width: W, height: H }]}>
      <View style={styles.shine} />
      <View style={[styles.screw, { left: W / 2 - 2.5, top: 4 }]}>
        <View style={styles.screwSlot} />
      </View>
      <View
        style={[
          styles.slot,
          INSET,
          { left: slotX - slotW / 2, width: slotW, top: slotTop, height: slotBottom - slotTop },
        ]}
      >
        {ribs}
      </View>
      {/* Ladder: a rail either side of the slot with a tick per position. */}
      {[ladderL, ladderR].map((x, side) => (
        <React.Fragment key={side}>
          <View style={[styles.rail, { left: x - 0.75, top: top - 0.9, height: bottom - top + 1.8 }]} />
          {marks.map((m) => (
            <View
              key={m.label}
              style={[
                styles.tick,
                { width: TICK_LEN + 0.75, top: m.y - 0.9, left: side === 0 ? x - TICK_LEN : x - 0.75 },
              ]}
            />
          ))}
        </React.Fragment>
      ))}
      {marks.map((m) => (
        <React.Fragment key={m.label}>
          {labels !== "right" && (
            <Text
              style={[
                MARKING,
                styles.label,
                {
                  fontSize: font,
                  lineHeight: font * 1.1,
                  top: m.y - font * 0.55,
                  right: W - (slotX - reach),
                  textAlign: "right",
                },
              ]}
            >
              {m.label}
            </Text>
          )}
          {labels !== "left" && (
            <Text
              style={[
                MARKING,
                styles.label,
                { fontSize: font, lineHeight: font * 1.1, top: m.y - font * 0.55, left: slotX + reach },
              ]}
            >
              {m.label}
            </Text>
          )}
        </React.Fragment>
      ))}
      <View style={[styles.title, { top: titleTop }]}>
        {title.map((t) => (
          <Text key={t} style={[MARKING, { fontSize: font * 0.9, lineHeight: font * 1.05 }]}>
            {t}
          </Text>
        ))}
      </View>
      {children}
    </View>
  );
}

// A black knob on a chrome stem; (x, y) is where the stem leaves the slot,
// at the lever's position on the ladder. The knob stands above that point
// (the lever leans forward), so the label beside it stays readable.
export function LeverKnob({ x, y, w, h, stem }: { x: number; y: number; w: number; h: number; stem: number }) {
  const stemW = Math.max(4, w * 0.16);
  const bottom = y - stem;
  return (
    <>
      <View
        style={[
          styles.stem,
          ROD,
          { left: x - stemW / 2, width: stemW, top: bottom - 2, height: stem + 3, borderRadius: stemW / 2 },
        ]}
      />
      <View style={[styles.collar, { left: x - stemW / 2 - 2, width: stemW + 4, top: y - 1.5 }]} />
      <View
        style={[
          styles.knob,
          KNOB,
          SHADOW,
          {
            left: x - w / 2,
            top: bottom - h,
            width: w,
            height: h,
            borderTopLeftRadius: h * 0.48,
            borderTopRightRadius: h * 0.48,
            borderBottomLeftRadius: h * 0.3,
            borderBottomRightRadius: h * 0.3,
          },
        ]}
      >
        <View
          style={[
            styles.highlight,
            { left: w * 0.24, width: w * 0.52, top: h * 0.14, height: h * 0.2, borderRadius: h * 0.1 },
          ]}
        />
        <View style={[styles.rim, { borderRadius: h * 0.3 }]} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  plate: {
    borderRadius: 7,
    borderWidth: 1,
    borderColor: PEDESTAL.plateEdge,
    overflow: "hidden",
  },
  shine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  screw: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#8d98a6",
    borderWidth: 0.5,
    borderColor: "#5b6573",
    alignItems: "center",
    justifyContent: "center",
  },
  screwSlot: {
    width: 3,
    height: 0.8,
    backgroundColor: "#4d5663",
  },
  slot: {
    position: "absolute",
    backgroundColor: "#08090a",
    borderRadius: 3,
    overflow: "hidden",
  },
  rib: {
    position: "absolute",
    left: 1,
    right: 1,
    height: 1.2,
    backgroundColor: "#3d4148",
  },
  rail: {
    position: "absolute",
    width: 1.5,
    backgroundColor: PEDESTAL.label,
  },
  tick: {
    position: "absolute",
    height: 1.8,
    backgroundColor: PEDESTAL.label,
  },
  label: {
    position: "absolute",
  },
  title: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  stem: {
    position: "absolute",
  },
  collar: {
    position: "absolute",
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#0b0c0e",
  },
  knob: {
    position: "absolute",
    overflow: "hidden",
  },
  highlight: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  rim: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
});
