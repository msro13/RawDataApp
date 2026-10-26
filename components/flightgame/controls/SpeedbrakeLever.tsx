// Speedbrake lever, left of the thrust levers on the pedestal (from the A350
// cockpit poster): forward (top) is RET, aft is FULL. It moves continuously
// with clicks at RET, 1/2 and FULL. From RET, pulled up past the RET detent
// it steps into ARM, towards the GND SPLRS ARMED placard: the ground
// spoilers are armed. Pushed back down it steps out of ARM, disarming them.
import React, { useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import type { LeverHandle } from "./LeverHandle";
import PosterPart, { artFit, type Art } from "./PosterPart";

type Props = {
  width: number;
  height: number;
  onChange: (v: number) => void; // 0 RET … 1 FULL
  onArm: (armed: boolean) => void; // ground spoilers
  initial?: number;
  armed?: boolean; // at the start
  ref?: Ref<LeverHandle>; // set(ARM = −1, or 0 RET … 1 FULL)
};

// Poster pixels on the canvas: the knob's stem at RET, 1/2 and FULL (the
// poster draws it at RET). The frame keeps the whole panel: the placard and
// the marks on both sides, and room above for the knob in ARM.
const ART: Art = { w: 222, h: 468, frame: [12, 14, 208, 446] };
const RET_Y = 230.4;
const HALF_Y = 321.6;
const FULL_Y = 423.6;
// ARM: the knob lifted this far above RET, towards the placard.
const ARM_LIFT = 22;
const plate = require("@/assets/pedestal/speedbrake_plate.png");
const knob = require("@/assets/pedestal/speedbrake_knob.png");

const DETENTS = [0, 0.5, 1];
const CAPTURE = 0.06;
// The lever's position: ARM, or 0 RET … 1 FULL.
const ARM = -1;

const yAt = (v: number) =>
  v === ARM
    ? RET_Y - ARM_LIFT
    : v <= 0.5
      ? RET_Y + (v / 0.5) * (HALF_Y - RET_Y)
      : HALF_Y + ((v - 0.5) / 0.5) * (FULL_Y - HALF_Y);
// The position for a knob height. ARM is entered 70 % of the way up from RET
// and left 30 % of the way, so a resting thumb does not flick it in and out.
const vAt = (y: number, armed: boolean) =>
  y < RET_Y - (armed ? 0.3 : 0.7) * ARM_LIFT
    ? ARM
    : Math.max(0, Math.min(1, y <= HALF_Y ? (0.5 * (y - RET_Y)) / (HALF_Y - RET_Y) : 0.5 + (0.5 * (y - HALF_Y)) / (FULL_Y - HALF_Y)));

// A firmer click for RET and the ARM step than for the other detents.
function feel(from: number, to: number) {
  if (to === ARM || from === ARM) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  else if (to === 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  else Haptics.selectionAsync().catch(() => {});
}

function SpeedbrakeLever({ width, height, onChange, onArm, initial = 0, armed = false, ref }: Props) {
  const start = armed ? ARM : initial;
  const [value, setValue] = useState(start);
  const valueRef = useRef(start);
  const startRef = useRef(start);
  const scaleRef = useRef(1);
  scaleRef.current = artFit(ART, width, height).s;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onArmRef = useRef(onArm);
  onArmRef.current = onArm;
  useImperativeHandle(
    ref,
    () => ({
      set: (v: number) => {
        valueRef.current = v;
        setValue(v);
      },
    }),
    []
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => {
          startRef.current = valueRef.current;
        })
        .onUpdate((e) => {
          const prev = valueRef.current;
          const raw = vAt(yAt(startRef.current) + e.translationY / Math.max(scaleRef.current, 1e-3), prev === ARM);
          const detent = raw === ARM ? ARM : DETENTS.find((d) => Math.abs(raw - d) < CAPTURE);
          const next = detent ?? raw;
          if (next === prev) return;
          if (detent !== undefined) feel(prev, next);
          valueRef.current = next;
          setValue(next);
          if (next === ARM || prev === ARM) onArmRef.current(next === ARM);
          onChangeRef.current(Math.max(0, next));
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
