import React, { useCallback, useMemo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { MOVING } from "@/components/flightgame/pfd/live";

import PosterPart, { artFit, type Art, type Warp } from "./PosterPart";
import { detent } from "../haptics";

type Props = {
  highlight?: boolean;
  width: number;
  height: number;
  leverCl: number; // CL detent, 0 IDLE … 1 TOGA
  leverMct: number; // FLX/MCT detent
  // The model's lever value: 0 IDLE … 1 TOGA; negative = reverse, −1 MAX REV.
  onChange: (t: number) => void;
  initial?: number;
  stretch?: boolean; // fill the height: a longer travel than the poster's
};

// The thrust quadrant from the A350 cockpit poster. Heights are poster
// pixels on the canvas: the grips line up with the detent marks (the poster
// draws the levers at FLX MCT). The poster has no reverse marks; the reverse
// range runs below 0 to MAX REV.
const ART: Art = { w: 510, h: 816, frame: [30, 40, 480, 800] };
// Stretched, the plate's own edges fill the box (the phone's tall column).
const ART_TALL: Art = { ...ART, frame: [38, 120, 474, 786] };
const TOGA_Y = 314.4;
const IDLE_Y = 659.1;
const DRAWN_Y = 394.8;
const REV_Y = 100; // reverse travel, IDLE to MAX REV
const LABEL_X = [103, 445]; // centres of the "0" marks, left and right
const LABEL_SIZE = 17;
const plate = require("@/assets/pedestal/graphite/thrust_plate.png");
const levers = require("@/assets/pedestal/thrust_levers.png");

const REV_IDLE = 0.3; // fraction of the reverse travel
// The model's lever value at REV IDLE: reverse selected, idle reverse thrust.
const MODEL_REV_IDLE = 0.02;
const DETENT_CAPTURE = 0.03;
const REV_IDLE_CAPTURE = 0.06;
// A gesture that starts at IDLE goes forward or into reverse once it has
// moved this far.
const SIDE_PICK = 0.015;
// Up to TLA 18° (approach thrust is about 9–14°) the lever travels 30 %
// further than the TLA scale draws it, so it is set more precisely there;
// above, the travel to CL, FLX/MCT and TOGA is shorter in proportion. The
// plate is stretched to match (its detent marks stay with the grips).
const FINE = 0.4; // lever position the longer travel runs to
const FINE_TRAVEL = 0.52; // its share of the forward travel

// Forward travel (0 IDLE … 1 TOGA, as drawn) for a lever position, and back.
function travelOf(pos: number): number {
  "worklet";
  return pos <= FINE
    ? (pos * FINE_TRAVEL) / FINE
    : FINE_TRAVEL + ((pos - FINE) * (1 - FINE_TRAVEL)) / (1 - FINE);
}
function posOfTravel(t: number): number {
  "worklet";
  return t <= FINE_TRAVEL
    ? (t * FINE) / FINE_TRAVEL
    : FINE + ((t - FINE_TRAVEL) * (1 - FINE)) / (1 - FINE_TRAVEL);
}

// The poster's height for a lever position on the TLA scale, and where the
// warp draws it.
const WARP: Warp = [
  [TOGA_Y, TOGA_Y],
  [IDLE_Y - FINE * (IDLE_Y - TOGA_Y), IDLE_Y - FINE_TRAVEL * (IDLE_Y - TOGA_Y)],
  [IDLE_Y, IDLE_Y],
];

// The lever's position: 0..1 forward (the model's value), −1..0 the reverse
// travel. Behind REV IDLE the model's reverse value rises linearly to MAX REV.
function toModel(pos: number): number {
  "worklet";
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

// Grip height on the canvas for a position, and back.
function gripAt(pos: number): number {
  "worklet";
  return pos >= 0 ? IDLE_Y - travelOf(pos) * (IDLE_Y - TOGA_Y) : IDLE_Y - pos * REV_Y;
}
function posAt(y: number): number {
  "worklet";
  return y <= IDLE_Y
    ? Math.min(1, posOfTravel((IDLE_Y - y) / (IDLE_Y - TOGA_Y)))
    : -Math.min(1, (y - IDLE_Y) / REV_Y);
}

// A click into each detent, heavier at the IDLE stop and at TOGA.
const click = (stop: boolean) => detent(stop);

function ThrustLever({ highlight, width, height, leverCl, leverMct, onChange, initial = 0, stretch = false }: Props) {
  // The lever moves on the UI thread, so it follows the finger even while
  // the JS thread draws the displays; the model gets each new position.
  const pos = useSharedValue(fromModel(initial));
  const startPos = useSharedValue(0);
  const side = useSharedValue(0);
  const art = stretch ? ART_TALL : ART;
  const fit = artFit(art, width, height, stretch);
  const sy = fit.sy;
  const emit = useCallback((t: number) => onChange(t), [onChange]);

  // Gesture handler (not PanResponder) so the levers and sidestick can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(() => {
    const detents = [0, leverCl, leverMct, 1, -REV_IDLE];
    const scale = Math.max(sy, 1e-3);
    return Gesture.Pan()
      .minDistance(0)
      .onBegin(() => {
        "worklet";
        startPos.set(pos.get());
        side.set(Math.sign(pos.get()));
      })
      .onUpdate((e) => {
        "worklet";
        let raw = posAt(gripAt(startPos.get()) + e.translationY / scale);
        // IDLE is a stop: forward thrust and reverse need separate pulls, as
        // the reverse latches only lift with the levers at IDLE.
        if (side.get() === 0 && Math.abs(raw) > SIDE_PICK) side.set(Math.sign(raw));
        if (side.get() > 0) raw = Math.max(0, raw);
        else if (side.get() < 0) raw = Math.min(0, raw);
        else raw = 0;
        let next = raw;
        for (const d of detents) {
          if (Math.abs(raw - d) < (d < 0 ? REV_IDLE_CAPTURE : DETENT_CAPTURE)) {
            next = d;
            break;
          }
        }
        if (next === pos.get()) return;
        if (detents.includes(next)) scheduleOnRN(click, next === 0 || next === 1);
        pos.set(next);
        scheduleOnRN(emit, toModel(next));
      });
  }, [leverCl, leverMct, sy, emit, pos, startPos, side]);

  const leverStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (gripAt(pos.get()) - DRAWN_Y) * sy }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <PosterPart width={width} height={height} art={art} plate={plate} parts={[]} stretch={stretch} warp={WARP}>
        {({ s, left, top }) => (
          <>
            <Animated.View
              style={[MOVING, { position: "absolute", left, top, width: art.w * s, height: art.h * sy }, leverStyle]}
            >
              <Image source={levers} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </Animated.View>
            {/* Reverse marks in the poster's style, under the 0 marks. */}
            {[
              { y: gripAt(-REV_IDLE), label: "REV" },
              { y: gripAt(-1), label: "MAX" },
            ].flatMap(({ y, label }) =>
              LABEL_X.map((x) => (
                <Text
                  key={`${label}${x}`}
                  style={[
                    styles.mark,
                    {
                      left: left + (x - 40) * s,
                      top: top + y * sy - LABEL_SIZE * 0.6 * s,
                      width: 80 * s,
                      fontSize: LABEL_SIZE * s,
                      lineHeight: LABEL_SIZE * 1.2 * s,
                    },
                  ]}
                >
                  {label}
                </Text>
              ))
            )}
            {highlight && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: "#78E5FF", borderRadius: 10 }]} />}
          </>
        )}
      </PosterPart>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  mark: {
    position: "absolute",
    color: "#ffffff",
    textAlign: "center",
    includeFontPadding: false,
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
// The quadrant's height at a width, when the width limits it.
export function thrustLeverHeight(width: number): number {
  const [x0, y0, x1, y1] = ART.frame;
  return (width * (y1 - y0)) / (x1 - x0);
}

export default React.memo(ThrustLever);
