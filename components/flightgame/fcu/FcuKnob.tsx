// An FCU knob on the touch screen (decided 20 Nov 2026, the user): a swipe
// across it turns it, a click every STEP_PT, a quick swipe's clicks
// counted FAST times; a tap pushes it; a swipe down pulls it (a swipe up
// pushes it too). A light tick for each click, a firmer one for a push or
// a pull. Drawn as the picture's: an orange ring round a grey knob, the
// heading's with its blue triangle. In the panel's design units (s:
// pixels a unit), centred on (cx, cy).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import { Poly } from "@/components/flightgame/pfd/prims";
import { FCU } from "@/components/flightgame/theme";

import { detent, knobTick } from "../haptics";

const STEP_PT = 7; // a click every 7 pt across
const TAP_PT = 6; // within this a touch is a tap
const PULL_PT = 16; // a swipe down (up) this far pulls (pushes)
const FAST_PT_S = 700; // a swipe this fast counts its clicks FAST times
export const FAST = 5;
// A knob drawn smaller than this (the FCU in phone landscape, between the
// bar and the glareshield) takes touches this wide all the same.
const MIN_TOUCH_PT = 44;

type Props = {
  s: number;
  cx: number;
  cy: number;
  ring: number; // the orange ring's radius
  knob: number; // the knob's radius
  heading?: boolean; // the HDG knob: its blue triangle
  label: string; // for VoiceOver
  onTurn: (clicks: number) => void;
  onPush: () => void;
  onPull: () => void;
};

export default function FcuKnob({ s, cx, cy, ring, knob, heading, label, onTurn, onPush, onPull }: Props) {
  // The grip's mark turns with the clicks.
  const [angle, setAngle] = useState(0);
  const handlers = useRef({ onTurn, onPush, onPull });
  useEffect(() => {
    handlers.current = { onTurn, onPush, onPull };
  });
  const gesture = useRef({ mode: null as null | "turn" | "axial", consumed: 0 });
  const slop = Math.max(0, (MIN_TOUCH_PT - 2 * ring * s) / 2);

  // The gesture hook's API (react-native-gesture-handler 3), its callbacks
  // on the JS thread, as the levers'.
  const pan = usePanGesture(
    useMemo(
      () => ({
        runOnJS: true,
        minDistance: 0,
        hitSlop: slop,
        onBegin: () => {
          gesture.current = { mode: null, consumed: 0 };
        },
        onUpdate: (e: { translationX: number; translationY: number; velocityX: number }) => {
          const g = gesture.current;
          const ax = Math.abs(e.translationX);
          const ay = Math.abs(e.translationY);
          if (g.mode === null) {
            if (ax >= TAP_PT && ax >= ay) g.mode = "turn";
            else if (ay >= TAP_PT) g.mode = "axial";
          }
          if (g.mode !== "turn") return;
          const total = Math.trunc(e.translationX / STEP_PT);
          const n = total - g.consumed;
          if (n === 0) return;
          g.consumed = total;
          const clicks = n * (Math.abs(e.velocityX) > FAST_PT_S ? FAST : 1);
          knobTick();
          setAngle((a) => a + n * 15);
          handlers.current.onTurn(clicks);
        },
        onDeactivate: (e: { translationY: number }) => {
          const g = gesture.current;
          if (g.mode === null) {
            detent(true);
            handlers.current.onPush();
          } else if (g.mode === "axial") {
            if (e.translationY >= PULL_PT) {
              detent(true);
              handlers.current.onPull();
            } else if (e.translationY <= -PULL_PT) {
              detent(true);
              handlers.current.onPush();
            }
          }
        },
      }),
      [slop]
    )
  );

  const d = 2 * ring * s;
  const k = 2 * knob * s;
  const o = ring - knob; // the knob inside the ring's box
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityHint="Swipe across to turn, tap to push, swipe down to pull"
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }, { name: "activate", label: "push" }, { name: "longpress", label: "pull" }]}
        onAccessibilityAction={(e) => {
          const a = e.nativeEvent.actionName;
          if (a === "increment") onTurn(1);
          else if (a === "decrement") onTurn(-1);
          else if (a === "activate") onPush();
          else if (a === "longpress") onPull();
        }}
        style={{
          position: "absolute",
          left: (cx - ring) * s,
          top: (cy - ring) * s,
          width: d,
          height: d,
          borderRadius: d / 2,
          borderWidth: Math.max(1, 3.2 * s),
          borderColor: FCU.ring,
          backgroundColor: FCU.panelEdge,
        }}
      >
        <View
          style={{
            position: "absolute",
            left: o * s - Math.max(1, 3.2 * s),
            top: o * s - Math.max(1, 3.2 * s),
            width: k,
            height: k,
            borderRadius: k / 2,
            backgroundColor: FCU.knob,
            borderWidth: Math.max(1, 2.5 * s),
            borderColor: FCU.knobShade,
            transform: [{ rotate: `${angle}deg` }],
          }}
        >
          {/* The grip's mark, and the knob's face. */}
          <View
            style={{
              position: "absolute",
              left: k / 2 - Math.max(1, 1.6 * s),
              top: 3 * s,
              width: Math.max(2, 3.2 * s),
              height: knob * 0.45 * s,
              borderRadius: 2 * s,
              backgroundColor: FCU.knobGrip,
            }}
          />
          {heading && (
            <View style={{ position: "absolute", left: 0, top: 0, width: k, height: k }}>
              <Poly
                k={s}
                pts={[
                  [knob - knob * 0.5, knob - knob * 0.3],
                  [knob + knob * 0.5, knob - knob * 0.3],
                  [knob, knob + knob * 0.5],
                ]}
                w={4}
                color={FCU.hdgMark}
              />
            </View>
          )}
        </View>
      </View>
    </GestureDetector>
  );
}
