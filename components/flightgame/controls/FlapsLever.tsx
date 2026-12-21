// Flaps lever, right of the thrust levers on the pedestal (from the A350
// cockpit poster): 0 forward (top) to FULL aft, one gate per position. Drag
// the knob, or tap above or below it to move one position.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import { COLORS } from "@/components/flightgame/theme";

import Caption, { CAPTION_H } from "./Caption";
import PosterPart, { artFit, type Art, type ArtFit } from "./PosterPart";
import { detent } from "../haptics";

type Props = {
  width: number;
  height: number;
  onChange: (position: number) => void; // 0, 1, 2, 3, 4 = FULL
  initial?: number;
  caption?: boolean; // the position in words under the lever (Caption.tsx)
};

// Poster pixels on the canvas: the gate's 0 and FULL marks and the middle
// of its slot. The poster prints only 0 and FULL; the marks for 1, 2 and 3
// are drawn here. The handle (the poster's knob without its stem and
// shadow, scripts/poster/flaps_extra.py) sits on the slot at the lever's
// mark, small enough to leave the marks beside the slot readable. The frame
// keeps the gate and the handle at FULL, nothing more, so the lever is as
// large as its box allows.
const ART: Art = { w: 240, h: 855, frame: [20, 8, 230, 340] };
const ZERO_Y = 63;
const FULL_Y = 302;
const SLOT_X = 116;
const LEFT_X = 88; // the gate's white brackets either side of the slot
const RIGHT_X = 143.5;
const HANDLE_W = 146 * 0.5;
const HANDLE_H = 143 * 0.5;
const LAST = 4;
const LABELS = ["0", "1", "2", "3", "FULL"];
const TAP_PX = 6; // a touch that moves less than this is a tap
const plate = require("@/assets/pedestal/graphite/flaps_plate.png");
const handle = require("@/assets/pedestal/flaps_handle.png");

const gateY = (n: number) => ZERO_Y + (n / LAST) * (FULL_Y - ZERO_Y);

function FlapsLever({ width, height, onChange, initial = 0, caption = false }: Props) {
  const artH = caption ? height - CAPTION_H : height;
  const [position, setPosition] = useState(initial);
  const positionRef = useRef(initial);
  const startRef = useRef(initial);
  // The latest layout and callback, for the gesture's callbacks (set after
  // each render: a ref is not to be written while rendering).
  const fitRef = useRef(artFit(ART, width, artH));
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    fitRef.current = artFit(ART, width, artH);
    onChangeRef.current = onChange;
  });

  // The gesture hook's API (react-native-gesture-handler 3): its callbacks
  // run on touches, never while rendering, which the React hooks rules can
  // see (the builder API's chain hid it). One config for the lever's life.
  const pan = usePanGesture(
    useMemo(() => {
      const step = () => ((FULL_Y - ZERO_Y) / LAST) * Math.max(fitRef.current.s, 1e-3);
      const set = (next: number) => {
        if (next === positionRef.current) return;
        detent();
        positionRef.current = next;
        setPosition(next);
        onChangeRef.current(next);
      };
      return {
        runOnJS: true,
        minDistance: 0,
        onBegin: () => {
          startRef.current = positionRef.current;
        },
        onUpdate: (e: { translationY: number }) => {
          if (Math.abs(e.translationY) < TAP_PX) return;
          const raw = startRef.current + e.translationY / step();
          set(Math.max(0, Math.min(LAST, Math.round(raw))));
        },
        onDeactivate: (e: { translationY: number; y: number }) => {
          if (Math.abs(e.translationY) >= TAP_PX) return;
          // A tap above the knob moves the lever up a gate, one below it
          // moves it down a gate.
          const { s, top } = fitRef.current;
          const y = gateY(positionRef.current);
          const dir = e.y < top + (y - HANDLE_H / 2) * s ? -1 : e.y > top + (y + HANDLE_H / 2) * s ? 1 : 0;
          set(Math.max(0, Math.min(LAST, positionRef.current + dir)));
        },
      };
    }, [])
  );

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height }}>
        <PosterPart width={width} height={artH} art={ART} plate={plate} parts={[]}>
          {(fit) => (
            <>
              <Gate fit={fit} />
              <Image
                source={handle}
                resizeMode="stretch"
                style={{
                  position: "absolute",
                  left: fit.left + (SLOT_X - HANDLE_W / 2) * fit.s,
                  top: fit.top + (gateY(position) - HANDLE_H / 2) * fit.s,
                  width: HANDLE_W * fit.s,
                  height: HANDLE_H * fit.s,
                }}
              />
            </>
          )}
        </PosterPart>
        {caption && <Caption text={`FLAPS ${LABELS[position]}`} color={COLORS.white} width={width} />}
      </View>
    </GestureDetector>
  );
}

// What the poster's gate lacks: the marks for 1, 2 and 3 on both sides, the
// left FULL mark (cut in half by the panel's edge, taken out of the plate by
// scripts/poster/flaps_extra.py) and the foot of the right-hand bracket,
// hidden there by the poster's shadow of the knob.
function Gate({ fit }: { fit: ArtFit }) {
  const { s, left, top } = fit;
  const line = (x: number, y: number, w: number, h: number) => (
    <View
      key={`${x},${y},${w}`}
      style={{ position: "absolute", left: left + x * s, top: top + y * s, width: w * s, height: h * s, backgroundColor: MARK }}
    />
  );
  const label = (n: number, side: -1 | 1) => (
    <Text
      key={`t${n}${side}`}
      style={{
        position: "absolute",
        top: top + (gateY(n) - 8) * s,
        height: 16 * s,
        width: 50 * s,
        left: left + (side < 0 ? LEFT_X - 16 - 50 : RIGHT_X + 16) * s,
        textAlign: side < 0 ? "right" : "left",
        color: MARK,
        fontSize: 13 * s,
        lineHeight: 16 * s,
      }}
    >
      {LABELS[n]}
    </Text>
  );
  return (
    <>
      {[1, 2, 3].flatMap((n) => [
        line(LEFT_X - 12, gateY(n) - 1.5, 13, 3),
        line(RIGHT_X - 1, gateY(n) - 1.5, 13, 3),
        label(n, -1),
        label(n, 1),
      ])}
      {line(LEFT_X - 12, FULL_Y - 1.5, 13, 3)}
      {label(LAST, -1)}
      {line(RIGHT_X - 1, 245, 2.5, FULL_Y - 245 + 1.5)}
    </>
  );
}

const MARK = "#e2e2e2";

// Memoised: the game screen redraws ten times a second for the displays.
// The lever's height at a width, when the width limits it.
export function flapsLeverHeight(width: number): number {
  const [x0, y0, x1, y1] = ART.frame;
  return (width * (y1 - y0)) / (x1 - x0);
}

export default React.memo(FlapsLever);
