import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import PosterPart, { artFit, type Art } from "./PosterPart";

type Props = {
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
const plate = require("@/assets/pedestal/thrust_plate.png");
const levers = require("@/assets/pedestal/thrust_levers.png");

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

// Grip height on the canvas for a position, and back.
const gripAt = (pos: number) => (pos >= 0 ? IDLE_Y - pos * (IDLE_Y - TOGA_Y) : IDLE_Y - pos * REV_Y);
const posAt = (y: number) =>
  y <= IDLE_Y ? Math.min(1, (IDLE_Y - y) / (IDLE_Y - TOGA_Y)) : -Math.min(1, (y - IDLE_Y) / REV_Y);

function ThrustLever({ width, height, leverCl, leverMct, onChange, initial = 0, stretch = false }: Props) {
  const [pos, setPos] = useState<number>(() => fromModel(initial));

  const posRef = useRef(pos);
  const startRef = useRef(pos);
  const sideRef = useRef(0);
  const scaleRef = useRef(1);
  const art = stretch ? ART_TALL : ART;
  scaleRef.current = artFit(art, width, height, stretch).sy;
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
        let raw = posAt(gripAt(startRef.current) + e.translationY / Math.max(scaleRef.current, 1e-3));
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

  return (
    <GestureDetector gesture={pan}>
      <PosterPart
        width={width}
        height={height}
        art={art}
        plate={plate}
        parts={[{ source: levers, shift: gripAt(pos) - DRAWN_Y }]}
        stretch={stretch}
      >
        {({ s, sy, left, top }) =>
          // Reverse marks in the poster's style, under the 0 marks.
          [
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
          )
        }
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
