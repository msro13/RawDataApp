import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { PEDESTAL, markingFont } from "./pedestal";

type Props = {
  width: number;
  height: number;
  leverCl: number; // CL detent, 0 IDLE … 1 TOGA
  leverMct: number; // FLX/MCT detent
  // The model's lever value: 0 IDLE … 1 TOGA; negative = reverse, −1 MAX REV.
  onChange: (t: number) => void;
  initial?: number;
};

// Lever head heights as fractions of the plate: TOGA at the top, then IDLE,
// then MAX REV, 20° behind IDLE for the 45° of forward travel. REV IDLE is
// a detent part of the way into the reverse range.
const HEAD_TOP = 0.07;
const HEAD_IDLE = 0.5;
const FWD = HEAD_IDLE - HEAD_TOP;
const REV = (FWD * 20) / 45;
const REV_IDLE = 0.3; // fraction of the reverse travel
// The model's lever value at REV IDLE: reverse selected, idle reverse thrust.
const MODEL_REV_IDLE = 0.02;
const DETENT_CAPTURE = 0.03;
const REV_IDLE_CAPTURE = 0.06;
// A gesture that starts at IDLE goes forward or into reverse once it has
// moved this far.
const SIDE_PICK = 0.015;

// The lever's position: 0..1 forward (the model's value), −1..0 the reverse
// travel. Behind REV IDLE the model's reverse value rises linearly to MAX REV.
function toModel(pos: number): number {
  if (pos >= 0) return pos;
  const r = -pos;
  return r <= REV_IDLE
    ? -MODEL_REV_IDLE * (r / REV_IDLE)
    : -(MODEL_REV_IDLE + ((1 - MODEL_REV_IDLE) * (r - REV_IDLE)) / (1 - REV_IDLE));
}

function fromModel(t: number): number {
  if (t >= 0) return Math.min(1, t);
  const m = Math.min(1, -t);
  return m <= MODEL_REV_IDLE
    ? -(m / MODEL_REV_IDLE) * REV_IDLE
    : -(REV_IDLE + ((m - MODEL_REV_IDLE) / (1 - MODEL_REV_IDLE)) * (1 - REV_IDLE));
}

// Head height (fraction of the plate) for a position, and back.
const headOf = (pos: number) =>
  pos >= 0 ? HEAD_TOP + (1 - pos) * FWD : HEAD_IDLE - pos * REV;
const posOfHead = (y: number) =>
  y <= HEAD_IDLE
    ? Math.min(1, 1 - (y - HEAD_TOP) / FWD)
    : -Math.min(1, (y - HEAD_IDLE) / REV);

// Colours of an A320 throttle quadrant.
const { plate: PLATE, plateEdge: PLATE_EDGE, slot: SLOT, slotFrame: SLOT_FRAME } = PEDESTAL;
const { notch: NOTCH, lever: LEVER, leverEdge: LEVER_EDGE, red: RED, label: LABEL } = PEDESTAL;

// Layout as fractions of the control's width (x) and height (y).
const SLOT_X = [0.37, 0.63];
const SLOT_W = 0.14;
const SLOT_TOP = 0.03;
const SLOT_BOTTOM = HEAD_IDLE + REV + 0.035;
const GRIP_BELOW = 0.19; // grip centre below the lever heads
const GRIP_H = 0.12;
const GRIP_X0 = 0.05;
const GRIP_X1 = 0.95;
const TOP_W = 0.25; // reverse-thrust latch on top of each lever
const TOP_H = 0.065;
const ARM_W = 0.1;

function ThrustLever({
  width,
  height,
  leverCl,
  leverMct,
  onChange,
  initial = 0,
}: Props) {
  const [pos, setPos] = useState<number>(() => fromModel(initial));

  const posRef = useRef(pos);
  const startRef = useRef(pos);
  const sideRef = useRef(0);
  const heightRef = useRef(height);
  heightRef.current = height;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Gesture handler (not PanResponder) so the levers and sidestick can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(() => {
    const detents = [0, leverCl, leverMct, 1, -REV_IDLE];
    const snap = (p: number) => {
      for (const d of detents) {
        const capture = d < 0 ? REV_IDLE_CAPTURE : DETENT_CAPTURE;
        if (Math.abs(p - d) < capture) return d;
      }
      return p;
    };
    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .onBegin(() => {
        startRef.current = posRef.current;
        sideRef.current = Math.sign(posRef.current);
      })
      .onUpdate((e) => {
        const H = Math.max(heightRef.current, 1);
        let raw = posOfHead(headOf(startRef.current) + e.translationY / H);
        // IDLE is a stop: forward thrust and reverse need separate pulls, as
        // the reverse latches only lift with the levers at IDLE.
        if (sideRef.current === 0 && Math.abs(raw) > SIDE_PICK) {
          sideRef.current = Math.sign(raw);
        }
        if (sideRef.current > 0) raw = Math.max(0, raw);
        else if (sideRef.current < 0) raw = Math.min(0, raw);
        else raw = 0;
        const next = snap(raw);
        if (next !== posRef.current && detents.includes(next)) {
          Haptics.selectionAsync().catch(() => {});
        }
        posRef.current = next;
        setPos(next);
        onChangeRef.current(toModel(next));
      });
  }, [leverCl, leverMct]);

  const W = width;
  const H = height;
  const yOf = (p: number) => headOf(p) * H;
  const headY = yOf(pos);
  const gripY = headY + GRIP_BELOW * H;
  const gripH = GRIP_H * H;
  const font = markingFont(W);
  const slotHalf = (SLOT_W * W) / 2;
  const reverse = pos < 0;

  const marks = [
    { p: 1, label: ["TO", "GA"], arrow: true },
    { p: leverMct, label: ["FLX", "MCT"], arrow: true },
    { p: leverCl, label: ["CL"], arrow: false },
    { p: 0, label: ["0"], arrow: false },
    { p: -REV_IDLE, label: ["REV"], arrow: false },
    { p: -1, label: ["MAX"], arrow: false },
  ];

  // Detent markings on the outer side of each slot.
  const markings = SLOT_X.map((sx, side) => {
    const outward = side === 0 ? -1 : 1;
    const edge = sx * W + outward * (slotHalf + 4);
    return (
      <React.Fragment key={side}>
        {marks.map((d) => {
          const y = yOf(d.p);
          const lines = d.label;
          const blockH = lines.length * font * 1.05;
          return (
            <React.Fragment key={d.label.join("")}>
              <View
                style={[
                  styles.notch,
                  { top: y - 1.5, width: 6, left: side === 0 ? edge - 6 : edge },
                ]}
              />
              {d.arrow && (
                <View
                  style={[
                    styles.arrow,
                    side === 0
                      ? { left: edge - 12, borderLeftWidth: 5, borderLeftColor: LABEL }
                      : { left: edge + 7, borderRightWidth: 5, borderRightColor: LABEL },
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
                      ? { left: edge - (d.arrow ? 12 : 8) - W * 0.3, alignItems: "flex-end" }
                      : { left: edge + (d.arrow ? 12 : 8), alignItems: "flex-start" }),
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
              top: yOf(leverMct) + 6,
              height: yOf(0) - yOf(leverMct) - 12,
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
              top: (yOf(leverCl) + yOf(0)) / 2 - (5 * font * 1.02) / 2,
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
        {/* Reverse-thrust latches on top of the levers, lifted in reverse. */}
        {SLOT_X.map((sx) => (
          <View
            key={`t${sx}`}
            style={[
              styles.latch,
              {
                left: sx * W - (TOP_W * W) / 2,
                width: TOP_W * W,
                top: headY - (TOP_H * H) / 2 - (reverse ? TOP_H * H * 0.45 : 0),
                height: TOP_H * H,
                borderRadius: (TOP_H * H) / 2,
                backgroundColor: reverse ? "#3d3d47" : LEVER,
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

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(ThrustLever);
