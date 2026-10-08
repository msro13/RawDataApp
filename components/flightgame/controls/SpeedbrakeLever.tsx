// Speedbrake lever, left of the thrust levers on the pedestal (from the A350
// cockpit poster): forward (top) is RET, aft is FULL. It moves continuously
// with clicks at RET, 1/2 and FULL.
import React, { useMemo, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import PosterPart, { artFit, type Art } from "./PosterPart";

type Props = {
  width: number;
  height: number;
  onChange: (v: number) => void; // 0 RET … 1 FULL
  initial?: number;
};

// Poster pixels on the canvas: the knob's stem at RET, 1/2 and FULL (the
// poster draws it at RET). The frame keeps the whole panel: the placard and
// the marks on both sides.
const ART: Art = { w: 222, h: 468, frame: [12, 30, 208, 446] };
const RET_Y = 230.4;
const HALF_Y = 321.6;
const FULL_Y = 423.6;
const plate = require("@/assets/pedestal/speedbrake_plate.png");
const knob = require("@/assets/pedestal/speedbrake_knob.png");

const DETENTS = [0, 0.5, 1];
const CAPTURE = 0.06;

const yAt = (v: number) => (v <= 0.5 ? RET_Y + (v / 0.5) * (HALF_Y - RET_Y) : HALF_Y + ((v - 0.5) / 0.5) * (FULL_Y - HALF_Y));
const vAt = (y: number) =>
  Math.max(0, Math.min(1, y <= HALF_Y ? (0.5 * (y - RET_Y)) / (HALF_Y - RET_Y) : 0.5 + (0.5 * (y - HALF_Y)) / (FULL_Y - HALF_Y)));

function SpeedbrakeLever({ width, height, onChange, initial = 0 }: Props) {
  const [value, setValue] = useState(initial);
  const valueRef = useRef(initial);
  const startRef = useRef(initial);
  const scaleRef = useRef(1);
  scaleRef.current = artFit(ART, width, height).s;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => {
          startRef.current = valueRef.current;
        })
        .onUpdate((e) => {
          const raw = vAt(yAt(startRef.current) + e.translationY / Math.max(scaleRef.current, 1e-3));
          const detent = DETENTS.find((d) => Math.abs(raw - d) < CAPTURE);
          const next = detent ?? raw;
          if (detent !== undefined && next !== valueRef.current) Haptics.selectionAsync().catch(() => {});
          valueRef.current = next;
          setValue(next);
          onChangeRef.current(next);
        }),
    []
  );

  return (
    <GestureDetector gesture={pan}>
      <PosterPart width={width} height={height} art={ART} plate={plate} parts={[{ source: knob, shift: yAt(value) - RET_Y }]} />
    </GestureDetector>
  );
}

// Memoised: the game screen redraws ten times a second for the displays.
// The panel's height at a width, when the width limits it.
export function speedbrakeLeverHeight(width: number): number {
  const [x0, y0, x1, y1] = ART.frame;
  return (width * (y1 - y0)) / (x1 - x0);
}

export default React.memo(SpeedbrakeLever);
