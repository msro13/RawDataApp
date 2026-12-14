// The FCU's close-up (14 Dec 2026, the user: "when the user taps on an
// empty space on the fcu, this gets zoomed in with an animation like if it
// was coming closer to the user"). It grows out of the panel on the
// glareshield, the cockpit dimming behind it, and works as the panel does:
// its knobs and pushbuttons are the same. A drag across its empty space
// pans it where it is wider than the screen; a tap there, or on the
// cockpit behind, sends it back. The geometry is `zoomFrame` in
// glareshield.ts, tested.
import React, { useCallback, useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { detent } from "../haptics";
import type { BackgroundTouch } from "./GlareshieldFcu";
import { zoomFrame, type ZoomRoom } from "./glareshield";

const OPEN_MS = 300;
const CLOSE_MS = 240;
const DIM = 0.55;

type Props = {
  from: { left: number; top: number }; // the panel on the glareshield
  s0: number; // its scale there
  s1: number; // the close-up's
  room: ZoomRoom;
  focusX: number; // the tapped point across the panel, in points at s0
  closing: boolean;
  onClose: () => void;
  onClosed: () => void;
  panel: (onBackground: (e: BackgroundTouch) => void) => React.ReactNode;
};

export default function FcuZoom({ from, s0, s1, room, focusX, closing, onClose, onClosed, panel }: Props) {
  const f = zoomFrame(from, s0, s1, room, focusX);
  const p = useSharedValue(0);
  const pan = useSharedValue(f.left);
  const startPan = useSharedValue(f.left);

  useEffect(() => {
    if (closing) {
      p.value = withTiming(0, { duration: CLOSE_MS, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done) scheduleOnRN(onClosed);
      });
    } else {
      p.value = withTiming(1, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) });
    }
  }, [closing, p, onClosed]);

  const { minLeft, maxLeft, w0, h0, w1, h1, top } = f;
  const k = s0 / s1;
  const cx0 = from.left + w0 / 2;
  const cy0 = from.top + h0 / 2;
  const cy1 = top + h1 / 2;
  const card = useAnimatedStyle(() => {
    const t = p.value;
    return {
      transform: [
        { translateX: (cx0 - w1 / 2) * (1 - t) + pan.value * t },
        { translateY: (cy0 - cy1) * (1 - t) },
        { scale: k + (1 - k) * t },
      ],
      shadowOpacity: 0.6 * t,
    };
  });
  const dim = useAnimatedStyle(() => ({ opacity: DIM * p.value }));

  const onBackground = useCallback(
    (e: BackgroundTouch) => {
      if (closing) return;
      if (e.phase === "begin") startPan.set(pan.get());
      else if (e.phase === "move") pan.set(Math.min(maxLeft, Math.max(minLeft, startPan.get() + e.dx)));
      else if (e.phase === "tap") {
        detent();
        onClose();
      }
    },
    [closing, pan, startPan, minLeft, maxLeft, onClose]
  );

  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dim]} />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => {
          detent();
          onClose();
        }}
        accessibilityRole="button"
        accessibilityLabel="Put the FCU back"
      />
      <Animated.View style={[styles.card, { top, width: w1, height: h1 }, card]}>{panel(onBackground)}</Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: "#000" },
  card: {
    position: "absolute",
    left: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 12,
  },
});
