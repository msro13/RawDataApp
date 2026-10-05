// A320 speedbrake lever, left of the thrust levers on the pedestal: forward
// (top) is RET, aft is FULL. It moves continuously with clicks at RET, 1/2
// and FULL.
import React, { useMemo, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { LadderPlate, LeverKnob, labelWidth, ladderReach } from "./LeverParts";

type Props = {
  width: number;
  height: number;
  onChange: (v: number) => void; // 0 RET … 1 FULL
  initial?: number;
};

const DETENTS = [
  { v: 0, label: "RET" },
  { v: 0.5, label: "1/2" },
  { v: 1, label: "FULL" },
];
const CAPTURE = 0.06;

// The plate's layout, px: the slot near the inner (right) edge, the markings
// on the outer side, the travel from RET at `top` to FULL at `bottom`.
function layout(W: number, H: number) {
  const knobW = Math.min(W * 0.46, 24);
  const knobH = Math.max(15, 0.095 * H);
  const stem = Math.max(4, 0.025 * H);
  const slotW = Math.max(7, 0.15 * W);
  const slotX = W - knobW / 2 - 3;
  const font = Math.max(6.5, Math.min(9, (slotX - ladderReach(slotW) - 3) / labelWidth("FULL", 1)));
  const top = knobH + stem + 6;
  const bottom = 0.76 * H;
  return { knobW, knobH, stem, slotW, slotX, font, top, bottom };
}

function SpeedbrakeLever({ width, height, onChange, initial = 0 }: Props) {
  const [value, setValue] = useState(initial);
  const valueRef = useRef(initial);
  const startRef = useRef(initial);
  const L = layout(width, height);
  const travelRef = useRef(L.bottom - L.top);
  travelRef.current = L.bottom - L.top;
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
          const travel = Math.max(travelRef.current, 1);
          const raw = Math.max(0, Math.min(1, startRef.current + e.translationY / travel));
          const detent = DETENTS.find((d) => Math.abs(raw - d.v) < CAPTURE);
          const next = detent ? detent.v : raw;
          if (detent && next !== valueRef.current) Haptics.selectionAsync().catch(() => {});
          valueRef.current = next;
          setValue(next);
          onChangeRef.current(next);
        }),
    []
  );

  const yOf = (v: number) => L.top + v * (L.bottom - L.top);

  return (
    <GestureDetector gesture={pan}>
      <LadderPlate
        width={width}
        height={height}
        slotX={L.slotX}
        slotW={L.slotW}
        top={yOf(0)}
        bottom={yOf(1)}
        marks={DETENTS.map((d) => ({ y: yOf(d.v), label: d.label }))}
        font={L.font}
        labels="left"
        title={["SPEED", "BRAKE"]}
        titleTop={L.bottom + 0.075 * height}
      >
        <LeverKnob x={L.slotX} y={yOf(value)} w={L.knobW} h={L.knobH} stem={L.stem} />
      </LadderPlate>
    </GestureDetector>
  );
}

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(SpeedbrakeLever);
