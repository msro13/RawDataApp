// A320 flaps lever, right of the thrust levers on the pedestal: 0 forward
// (top) to FULL aft, one gate per position. Drag the handle, or tap above or
// below it to move one position.
import React, { useMemo, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { LadderPlate, LeverKnob, labelWidth, ladderReach } from "./LeverParts";

type Props = {
  width: number;
  height: number;
  onChange: (position: number) => void; // 0, 1, 2, 3, 4 = FULL
  initial?: number;
};

const POSITIONS = ["0", "1", "2", "3", "FULL"];
const LAST = POSITIONS.length - 1;
const TAP_PX = 6; // a touch that moves less than this is a tap

// The plate's layout, px. The slot is in the middle with markings on both
// sides when the plate is wide enough, otherwise to the left with the
// markings on the outer (right) side. The gates run from 0 at `top` to FULL
// at `bottom`.
function layout(W: number, H: number) {
  const knobW = Math.min(W * 0.58, 36);
  const knobH = Math.max(16, 0.11 * H);
  const stem = Math.max(4, 0.025 * H);
  const slotW = Math.max(8, 0.15 * W);
  const both = W >= 76;
  const slotX = both ? W / 2 : knobW / 2 + 3;
  const room = both ? slotX - ladderReach(slotW) - 3 : W - slotX - ladderReach(slotW) - 3;
  const font = Math.max(6.5, Math.min(9, room / labelWidth("FULL", 1)));
  const top = knobH + stem + 6;
  const bottom = 0.79 * H;
  return { knobW, knobH, stem, slotW, slotX, both, font, top, bottom };
}

function FlapsLever({ width, height, onChange, initial = 0 }: Props) {
  const [position, setPosition] = useState(initial);
  const positionRef = useRef(initial);
  const startRef = useRef(initial);
  const L = layout(width, height);
  const layoutRef = useRef(L);
  layoutRef.current = L;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(() => {
    const step = () => Math.max(layoutRef.current.bottom - layoutRef.current.top, 1) / LAST;
    const set = (next: number) => {
      if (next === positionRef.current) return;
      Haptics.selectionAsync().catch(() => {});
      positionRef.current = next;
      setPosition(next);
      onChangeRef.current(next);
    };
    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .onBegin(() => {
        startRef.current = positionRef.current;
      })
      .onUpdate((e) => {
        if (Math.abs(e.translationY) < TAP_PX) return;
        const raw = startRef.current + e.translationY / step();
        set(Math.max(0, Math.min(LAST, Math.round(raw))));
      })
      .onEnd((e) => {
        if (Math.abs(e.translationY) >= TAP_PX) return;
        // A tap above the knob moves the lever up a gate, one below the
        // stem's foot moves it down a gate.
        const { top, stem, knobH } = layoutRef.current;
        const y = top + positionRef.current * step();
        const dir = e.y < y - stem - knobH ? -1 : e.y > y + 3 ? 1 : 0;
        set(Math.max(0, Math.min(LAST, positionRef.current + dir)));
      });
  }, []);

  const yOf = (n: number) => L.top + (n / LAST) * (L.bottom - L.top);

  return (
    <GestureDetector gesture={pan}>
      <LadderPlate
        width={width}
        height={height}
        slotX={L.slotX}
        slotW={L.slotW}
        top={yOf(0)}
        bottom={yOf(LAST)}
        marks={POSITIONS.map((label, n) => ({ y: yOf(n), label }))}
        font={L.font}
        labels={L.both ? "both" : "right"}
        title={["FLAPS"]}
        titleTop={L.bottom + 0.075 * height}
      >
        <LeverKnob x={L.slotX} y={yOf(position)} w={L.knobW} h={L.knobH} stem={L.stem} />
      </LadderPlate>
    </GestureDetector>
  );
}

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(FlapsLever);
