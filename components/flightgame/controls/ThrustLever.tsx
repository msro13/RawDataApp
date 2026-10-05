import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { A350_900 } from "@/sim/aircraft/profiles/a350-900";

type Props = {
  width: number;
  height: number;
  onChange: (t: number) => void;
  initial?: number;
};

// Airbus-style detents. The lever sticks to a detent when dragged close to
// it, with a haptic click.
const DETENTS = [
  { value: 0, label: ["0"] },
  { value: A350_900.leverCl, label: ["CL"] },
  { value: A350_900.leverMct, label: ["FLX", "MCT"] },
  { value: 1, label: ["TO", "GA"] },
];
const DETENT_CAPTURE = 0.03;

function snapToDetent(v: number): number {
  for (const d of DETENTS) {
    if (Math.abs(v - d.value) < DETENT_CAPTURE) return d.value;
  }
  return v;
}

// Colours of an A320 throttle quadrant: light blue-grey plate, dark slots,
// black levers and grip, red A/T disconnect buttons.
const PLATE = "#8fb5d0";
const PLATE_EDGE = "#5f86a2";
const SLOT = "#23272e";
const SLOT_FRAME = "#6f97b2";
const NOTCH = "#55748c";
const LEVER = "#1c1c21";
const LEVER_EDGE = "#3c3c44";
const RED = "#e5251f";
const LABEL = "#ffffff";

// Layout as fractions of the control's width (x) and height (y).
const SLOT_X = [0.37, 0.63];
const SLOT_W = 0.14;
const SLOT_TOP = 0.03;
const SLOT_BOTTOM = 0.66;
const HEAD_TOP = 0.08; // lever head at TOGA
const HEAD_BOTTOM = 0.6; // lever head at IDLE
const GRIP_BELOW = 0.25; // grip centre below the lever heads
const GRIP_H = 0.15;
const GRIP_X0 = 0.05;
const GRIP_X1 = 0.95;
const TOP_W = 0.25; // reverse-thrust latch on top of each lever
const TOP_H = 0.075;
const ARM_W = 0.1;

export default function ThrustLever({
  width,
  height,
  onChange,
  initial = 0,
}: Props) {
  const [thrust, setThrust] = useState<number>(initial);

  const thrustRef = useRef(initial);
  const startRef = useRef(initial);
  const heightRef = useRef(height);
  heightRef.current = height;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Gesture handler (not PanResponder) so the lever and sidestick can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => {
          startRef.current = thrustRef.current;
        })
        .onUpdate((e) => {
          const travelPx = (HEAD_BOTTOM - HEAD_TOP) * Math.max(heightRef.current, 1);
          const delta = -e.translationY / travelPx;
          const raw = Math.max(0, Math.min(1, startRef.current + delta));
          const next = snapToDetent(raw);
          const prev = thrustRef.current;
          if (
            next !== prev &&
            DETENTS.some((d) => d.value === next)
          ) {
            Haptics.selectionAsync().catch(() => {});
          }
          thrustRef.current = next;
          setThrust(next);
          onChangeRef.current(next);
        }),
    []
  );

  const W = width;
  const H = height;
  const yOf = (t: number) => (HEAD_TOP + (1 - t) * (HEAD_BOTTOM - HEAD_TOP)) * H;
  const headY = yOf(thrust);
  const gripY = headY + GRIP_BELOW * H;
  const gripH = GRIP_H * H;
  const font = Math.max(8, Math.min(12, W * 0.06));
  const slotHalf = (SLOT_W * W) / 2;

  // Detent markings on the outer side of each slot.
  const markings = SLOT_X.map((sx, side) => {
    const outward = side === 0 ? -1 : 1;
    const edge = sx * W + outward * (slotHalf + 4);
    return (
      <React.Fragment key={side}>
        {DETENTS.map((d) => {
          const y = yOf(d.value);
          const lines = d.label;
          const blockH = lines.length * font * 1.05;
          const arrow = d.value >= A350_900.leverMct;
          return (
            <React.Fragment key={d.label.join("")}>
              <View
                style={[
                  styles.notch,
                  { top: y - 1.5, width: 6, left: side === 0 ? edge - 6 : edge },
                ]}
              />
              {arrow && (
                <View
                  style={[
                    styles.arrow,
                    side === 0
                      ? { left: edge - 13, borderLeftWidth: 6, borderLeftColor: LABEL }
                      : { left: edge + 7, borderRightWidth: 6, borderRightColor: LABEL },
                    { top: y - 4 },
                  ]}
                />
              )}
              <View
                style={[
                  styles.labelBlock,
                  {
                    top: y - blockH / 2,
                    width: W * 0.3,
                    ...(side === 0
                      ? { left: edge - (arrow ? 13 : 8) - W * 0.3, alignItems: "flex-end" }
                      : { left: edge + (arrow ? 13 : 8), alignItems: "flex-start" }),
                  },
                ]}
              >
                {lines.map((l) => (
                  <Text key={l} style={[styles.label, { fontSize: font, lineHeight: font * 1.05 }]}>
                    {l}
                  </Text>
                ))}
              </View>
            </React.Fragment>
          );
        })}
        {/* A/THR range, from FLX MCT down to 0, with the letters stacked. */}
        <View
          style={[
            styles.athrLine,
            {
              left: side === 0 ? edge - 10 : edge + 9,
              top: yOf(A350_900.leverMct) + 6,
              height: yOf(0) - yOf(A350_900.leverMct) - 12,
            },
          ]}
        />
        <View
          style={[
            styles.labelBlock,
            {
              left: side === 0 ? edge - 10 - font * 1.6 : edge + 13,
              width: font * 1.4,
              alignItems: "center",
              top: (yOf(A350_900.leverCl) + yOf(0)) / 2 - (5 * font * 1.02) / 2,
            },
          ]}
        >
          {["A", "/", "T", "H", "R"].map((c, i) => (
            <Text key={i} style={[styles.label, { fontSize: font, lineHeight: font * 1.02 }]}>
              {c}
            </Text>
          ))}
        </View>
      </React.Fragment>
    );
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.plate, { width: W, height: H }]}>
        {SLOT_X.map((sx) => (
          <View
            key={`s${sx}`}
            style={[
              styles.slot,
              {
                left: sx * W - slotHalf,
                width: 2 * slotHalf,
                top: SLOT_TOP * H,
                height: (SLOT_BOTTOM - SLOT_TOP) * H,
              },
            ]}
          />
        ))}
        {markings}

        {/* Lever arms from each head down to the common grip. */}
        {SLOT_X.map((sx) => (
          <View
            key={`a${sx}`}
            style={[
              styles.arm,
              {
                left: sx * W - (ARM_W * W) / 2,
                width: ARM_W * W,
                top: headY,
                height: gripY - headY,
              },
            ]}
          />
        ))}
        {/* Reverse-thrust latches on top of the levers (not active: the
            game's A350 has no reversers). */}
        {SLOT_X.map((sx) => (
          <View
            key={`t${sx}`}
            style={[
              styles.latch,
              {
                left: sx * W - (TOP_W * W) / 2,
                width: TOP_W * W,
                top: headY - (TOP_H * H) / 2,
                height: TOP_H * H,
                borderRadius: (TOP_H * H) / 2,
              },
            ]}
          >
            <View style={[styles.shine, { height: TOP_H * H * 0.35 }]} />
          </View>
        ))}

        {/* Common grip with the red A/T DISC buttons at both ends. */}
        <View
          style={[
            styles.grip,
            {
              left: GRIP_X0 * W,
              width: (GRIP_X1 - GRIP_X0) * W,
              top: gripY - gripH / 2,
              height: gripH,
              borderRadius: gripH / 2,
            },
          ]}
        >
          <View style={[styles.shine, { height: gripH * 0.3 }]} />
          <View style={[styles.shade, { height: gripH * 0.3 }]} />
          <View style={styles.seam} />
          {[0, 1].map((end) => (
            <View
              key={end}
              style={[
                styles.disc,
                {
                  width: gripH * 0.42,
                  height: gripH * 0.42,
                  borderRadius: gripH * 0.21,
                  top: gripH * 0.29,
                  ...(end === 0 ? { left: gripH * 0.12 } : { right: gripH * 0.12 }),
                },
              ]}
            />
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  plate: {
    backgroundColor: PLATE,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: PLATE_EDGE,
    overflow: "hidden",
  },
  slot: {
    position: "absolute",
    backgroundColor: SLOT,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: SLOT_FRAME,
  },
  notch: {
    position: "absolute",
    height: 3,
    backgroundColor: NOTCH,
  },
  arrow: {
    position: "absolute",
    width: 0,
    height: 0,
    borderTopWidth: 4,
    borderBottomWidth: 4,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
  },
  labelBlock: {
    position: "absolute",
  },
  label: {
    color: LABEL,
    fontWeight: "800",
    includeFontPadding: false,
  },
  athrLine: {
    position: "absolute",
    width: 1.5,
    backgroundColor: LABEL,
  },
  arm: {
    position: "absolute",
    backgroundColor: LEVER,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: LEVER_EDGE,
  },
  latch: {
    position: "absolute",
    backgroundColor: LEVER,
    borderWidth: 1,
    borderColor: LEVER_EDGE,
    overflow: "hidden",
  },
  grip: {
    position: "absolute",
    backgroundColor: LEVER,
    borderWidth: 1,
    borderColor: LEVER_EDGE,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  shine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  shade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  seam: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "50%",
    width: 2,
    marginLeft: -1,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  disc: {
    position: "absolute",
    backgroundColor: RED,
    borderWidth: 1,
    borderColor: "#7a0f0b",
  },
});
