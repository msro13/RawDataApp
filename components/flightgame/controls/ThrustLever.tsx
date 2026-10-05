import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import {
  ARM,
  ARM_LOWER,
  CHROME,
  CHROME_DARK,
  INSET,
  MARKING,
  METAL,
  PEDESTAL,
  RED_RIM,
  SHADOW,
  SHADOW_SOFT,
  STRIP,
} from "./pedestal";

type Props = {
  width: number;
  height: number;
  leverCl: number; // CL detent, 0 IDLE … 1 TOGA
  leverMct: number; // FLX/MCT detent
  // The model's lever value: 0 IDLE … 1 TOGA; negative = reverse, −1 MAX REV.
  onChange: (t: number) => void;
  initial?: number;
};

// Grip centre heights as fractions of the plate: TOGA at the top, then IDLE,
// then MAX REV, 20° behind IDLE for the 45° of forward travel. REV IDLE is
// a detent part of the way into the reverse range. The detent markings line
// up with the grip.
const GRIP_TOGA = 0.26;
const FWD = 0.43;
const GRIP_IDLE = GRIP_TOGA + FWD;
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

// Grip height (fraction of the plate) for a position, and back.
const gripAt = (pos: number) =>
  pos >= 0 ? GRIP_TOGA + (1 - pos) * FWD : GRIP_IDLE - pos * REV;
const posAt = (y: number) =>
  y <= GRIP_IDLE
    ? Math.min(1, 1 - (y - GRIP_TOGA) / FWD)
    : -Math.min(1, (y - GRIP_IDLE) / REV);

// Lever parts as fractions of the plate height.
const GRIP_H = 0.095;
const ARM_LEN = 0.2; // grip centre to latch centre
const LATCH_H = 0.055;
const PLACARD_H = 0.05;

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
        let raw = posAt(gripAt(startRef.current) + e.translationY / H);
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
  const yOf = (p: number) => gripAt(p) * H;

  // Across the plate: a marking strip down each side, then the two levers,
  // whose grips reach the rails of the markings.
  const font = Math.max(7.5, Math.min(9.5, W * 0.053));
  const lineH = font * 1.04;
  const colW = font * 2.5; // widest label: MCT, MAX
  const railX = 5 + colW + 3; // left rail; the right one mirrors it
  const stripW = railX + 4;
  const gx0 = railX + 8; // grip ends
  const gx1 = W - gx0;
  const half = (gx1 - gx0) / 2; // one lever's grip
  const centres = [W / 2 - half / 2, W / 2 + half / 2];
  const armW = half * 0.6;
  const latchW = half * 0.88;
  const slotW = Math.max(5, 0.034 * W);
  const gripH = Math.max(14, GRIP_H * H);
  const latchH = Math.max(9, LATCH_H * H);
  const armLen = ARM_LEN * H;
  const placardH = Math.max(9, PLACARD_H * H);

  const gripY = yOf(pos);
  const reverse = pos < 0;
  const latchY = gripY - armLen - (reverse ? latchH * 0.35 : 0);
  // The slots run from the latches at TOGA to the latches at MAX REV.
  const slotTop = yOf(1) - armLen - latchH / 2 - 3;
  const slotBottom = yOf(-1) - armLen + latchH / 2 + 3;

  const marks = [
    { p: 1, label: ["TO", "GA"], arrow: true },
    { p: leverMct, label: ["FLX", "MCT"], arrow: true },
    { p: leverCl, label: ["CL"], arrow: true },
    { p: 0, label: ["0"], arrow: false },
    { p: -REV_IDLE, label: ["REV"], arrow: false },
    { p: -1, label: ["MAX"], arrow: false },
  ];
  // A/THR letters stacked between CL and 0, clear of both labels.
  const athrTop = yOf(leverCl) + lineH / 2 + 2;
  const athrSpan = yOf(0) - lineH / 2 - 2 - athrTop;
  const athrPitch = Math.min(lineH, athrSpan / 5);
  const athrFont = athrPitch / 1.04;

  const markings = [0, 1].map((side) => {
    const left = side === 0;
    const rail = left ? railX : W - railX;
    const inward = left ? 1 : -1; // towards the levers
    return (
      <React.Fragment key={side}>
        <View
          style={[
            styles.strip,
            STRIP,
            left
              ? { left: 0, borderRightWidth: 1 }
              : { right: 0, borderLeftWidth: 1 },
            { width: stripW },
          ]}
        />
        {[8, H - 13].map((y) => (
          <View key={y} style={[styles.screw, { left: left ? stripW / 2 - 2.5 : W - stripW / 2 - 2.5, top: y }]}>
            <View style={styles.screwSlot} />
          </View>
        ))}
        {/* Rail of the A/THR range, FLX MCT down to 0. */}
        <View
          style={[
            styles.rail,
            { left: rail - 0.75, top: yOf(leverMct), height: yOf(0) - yOf(leverMct) },
          ]}
        />
        {marks.map((d) => {
          const y = yOf(d.p);
          const blockH = d.label.length * lineH;
          return (
            <React.Fragment key={d.label.join("")}>
              {d.arrow ? (
                <View
                  style={[
                    styles.arrow,
                    { top: y - 3.5 },
                    left
                      ? { left: rail, borderLeftWidth: 6, borderLeftColor: PEDESTAL.label }
                      : { left: rail - 6, borderRightWidth: 6, borderRightColor: PEDESTAL.label },
                  ]}
                />
              ) : (
                <View style={[styles.tick, { top: y - 0.9, left: left ? rail - 0.75 : rail - 5.25 }]} />
              )}
              <View
                style={[
                  styles.labelBlock,
                  {
                    top: y - blockH / 2,
                    width: colW + 2,
                    ...(left
                      ? { left: rail - 3 - colW - 2, alignItems: "flex-end" }
                      : { left: rail + 3, alignItems: "flex-start" }),
                  },
                ]}
              >
                {d.label.map((l) => (
                  <Text key={l} style={[MARKING, { fontSize: font, lineHeight: lineH }]}>
                    {l}
                  </Text>
                ))}
              </View>
            </React.Fragment>
          );
        })}
        <View
          style={[
            styles.labelBlock,
            {
              top: athrTop + (athrSpan - 5 * athrPitch) / 2,
              left: rail - inward * (3 + font * 0.6) - font * 0.6,
              width: font * 1.2,
              alignItems: "center",
            },
          ]}
        >
          {["A", "/", "T", "H", "R"].map((c, i) => (
            <Text key={i} style={[MARKING, { fontSize: athrFont, lineHeight: athrPitch }]}>
              {c}
            </Text>
          ))}
        </View>
      </React.Fragment>
    );
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.plate, METAL, { width: W, height: H }]}>
        {markings}
        <View style={styles.plateShine} />
        {centres.map((cx) => (
          <View
            key={`s${cx}`}
            style={[
              styles.slot,
              INSET,
              { left: cx - slotW / 2, width: slotW, top: slotTop, height: slotBottom - slotTop },
            ]}
          />
        ))}

        {/* Lever arms from the latches down to the grip: a narrow upper part,
            then a wider, darker shoulder. */}
        {centres.map((cx) => (
          <React.Fragment key={`a${cx}`}>
            <View
              style={[
                styles.arm,
                ARM,
                SHADOW_SOFT,
                { left: cx - armW * 0.39, width: armW * 0.78, top: latchY, height: gripY - latchY },
              ]}
            />
            <View
              style={[
                styles.shoulder,
                ARM_LOWER,
                SHADOW_SOFT,
                {
                  left: cx - armW / 2,
                  width: armW,
                  top: latchY + armLen * 0.45,
                  height: gripY - latchY - armLen * 0.45,
                },
              ]}
            />
          </React.Fragment>
        ))}

        {/* Reverse-thrust latches across the top of the levers, lifted in
            reverse. */}
        {centres.map((cx) => {
          const capW = Math.max(3.5, latchW * 0.1);
          return (
            <View
              key={`t${cx}`}
              style={{
                position: "absolute",
                left: cx - latchW / 2,
                width: latchW,
                top: latchY - latchH / 2,
                height: latchH,
              }}
            >
              <View style={[styles.fill, CHROME, SHADOW, { borderRadius: latchH * 0.3 }]} />
              {[0, 1].map((end) => (
                <View
                  key={end}
                  style={[
                    styles.cap,
                    CHROME_DARK,
                    {
                      width: capW,
                      top: -latchH * 0.12,
                      bottom: -latchH * 0.12,
                      borderRadius: capW / 2,
                      ...(end === 0 ? { left: 0 } : { right: 0 }),
                    },
                  ]}
                />
              ))}
            </View>
          );
        })}

        {/* Engine number placards under the grip. */}
        {centres.map((cx, n) => (
          <View
            key={`n${cx}`}
            style={[
              styles.engine,
              {
                left: cx - placardH * 0.6,
                width: placardH * 1.2,
                top: gripY + gripH / 2 + 1,
                height: placardH,
              },
            ]}
          >
            <Text style={[styles.engineText, { fontSize: placardH * 0.78, lineHeight: placardH }]}>{n + 1}</Text>
          </View>
        ))}

        {/* The grips: a chrome bar per lever, tapered at the outer end, where
            the red A/THR disconnect pushbutton sits. */}
        {[0, 1].map((side) => {
          const left = side === 0;
          const taper = gripH * 0.6;
          const rimW = gripH * 0.3;
          const outer = left ? gx0 : gx1;
          const inner = W / 2 + (left ? -0.75 : 0.75);
          const bodyFrom = left ? outer + taper : inner;
          const bodyTo = left ? inner : outer - taper;
          const endFrom = left ? outer + rimW * 0.4 : outer - taper - 3;
          return (
            <React.Fragment key={`g${side}`}>
              <View
                style={[
                  styles.grip,
                  CHROME,
                  SHADOW,
                  {
                    left: bodyFrom,
                    width: bodyTo - bodyFrom,
                    top: gripY - gripH / 2,
                    height: gripH,
                    borderRadius: 2,
                  },
                ]}
              />
              <View
                style={[
                  styles.grip,
                  CHROME,
                  {
                    left: endFrom,
                    width: taper + 3 - rimW * 0.4,
                    top: gripY - gripH * 0.39,
                    height: gripH * 0.78,
                    ...(left
                      ? { borderTopLeftRadius: gripH * 0.3, borderBottomLeftRadius: gripH * 0.3 }
                      : { borderTopRightRadius: gripH * 0.3, borderBottomRightRadius: gripH * 0.3 }),
                  },
                ]}
              />
              <View
                style={[
                  styles.grip,
                  RED_RIM,
                  {
                    left: outer - rimW / 2,
                    width: rimW,
                    top: gripY - gripH * 0.31,
                    height: gripH * 0.62,
                    borderRadius: rimW / 2,
                  },
                ]}
              />
            </React.Fragment>
          );
        })}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  plate: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PEDESTAL.plateEdge,
    overflow: "hidden",
  },
  plateShine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  strip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderColor: "rgba(40, 50, 64, 0.35)",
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
    backgroundColor: PEDESTAL.slot,
    borderRadius: 3,
  },
  rail: {
    position: "absolute",
    width: 1.5,
    backgroundColor: PEDESTAL.label,
  },
  tick: {
    position: "absolute",
    width: 6,
    height: 1.8,
    backgroundColor: PEDESTAL.label,
  },
  arrow: {
    position: "absolute",
    width: 0,
    height: 0,
    borderTopWidth: 3.5,
    borderBottomWidth: 3.5,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
  },
  labelBlock: {
    position: "absolute",
  },
  arm: {
    position: "absolute",
    borderRadius: 2,
  },
  shoulder: {
    position: "absolute",
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  fill: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  cap: {
    position: "absolute",
  },
  grip: {
    position: "absolute",
  },
  engine: {
    position: "absolute",
    backgroundColor: "#121417",
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  engineText: {
    color: "#f2f4f6",
    fontWeight: "800",
    includeFontPadding: false,
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(ThrustLever);
