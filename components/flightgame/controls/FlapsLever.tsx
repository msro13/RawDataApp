// Flaps lever, right of the thrust levers on the pedestal (from the A350
// cockpit poster): 0 forward (top) to FULL aft, one gate per position. Drag
// the knob, or tap above or below it to move one position.
import React, { useMemo, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import PosterPart, { artFit, type Art } from "./PosterPart";

type Props = {
  width: number;
  height: number;
  onChange: (position: number) => void; // 0, 1, 2, 3, 4 = FULL
  initial?: number;
};

// Poster pixels on the canvas: the gate's 0 and FULL marks (the poster draws
// the lever at 0). The big knob hangs below its gate mark, so the plate runs
// on under the gate to give it room at FULL.
const ART: Art = { w: 240, h: 855, frame: [20, 0, 230, 560] };
const ZERO_Y = 60;
const FULL_Y = 306.6;
const KNOB_TOP = 103; // knob at 0, top and bottom
const KNOB_BOTTOM = 293;
const LAST = 4;
const TAP_PX = 6; // a touch that moves less than this is a tap
const plate = require("@/assets/pedestal/flaps_plate.png");
const knob = require("@/assets/pedestal/flaps_knob.png");

const gateY = (n: number) => ZERO_Y + (n / LAST) * (FULL_Y - ZERO_Y);

function FlapsLever({ width, height, onChange, initial = 0 }: Props) {
  const [position, setPosition] = useState(initial);
  const positionRef = useRef(initial);
  const startRef = useRef(initial);
  const fitRef = useRef(artFit(ART, width, height));
  fitRef.current = artFit(ART, width, height);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(() => {
    const step = () => ((FULL_Y - ZERO_Y) / LAST) * Math.max(fitRef.current.s, 1e-3);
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
        // A tap above the knob moves the lever up a gate, one below it moves
        // it down a gate.
        const { s, top } = fitRef.current;
        const shift = gateY(positionRef.current) - ZERO_Y;
        const dir = e.y < top + (KNOB_TOP + shift) * s ? -1 : e.y > top + (KNOB_BOTTOM + shift) * s ? 1 : 0;
        set(Math.max(0, Math.min(LAST, positionRef.current + dir)));
      });
  }, []);

  return (
    <GestureDetector gesture={pan}>
      <PosterPart
        width={width}
        height={height}
        art={ART}
        plate={plate}
        parts={[{ source: knob, shift: gateY(position) - ZERO_Y }]}
      />
    </GestureDetector>
  );
}

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(FlapsLever);
