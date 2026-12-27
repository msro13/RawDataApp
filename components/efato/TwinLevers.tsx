// The thrust levers of the engine failure practice: the flight game's
// quadrant (flightgame/controls/ThrustLever.tsx, its plate, travel and
// detents) with the two levers apart. Dragged anywhere, they go together,
// until the ECAM asks for the failed engine's: then each follows its own
// thumb, and the one brought to IDLE is reported. The failed engine's stays
// there; the other springs back where it was, as the pilot monitoring stops
// it (levers.ts). From then on the live lever is the only one that moves.
//
// The levers move on the UI thread (worklets); the game gets the live
// lever's position through scheduleOnRN. The same levers are dragged in the
// flight deck's 3D view (look/LookView.tsx), which moves these through the
// handle, by the same rules; where the two stand is the screen's.
import React, { useCallback, useEffect, useImperativeHandle, useMemo, useState, type Ref } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";

import { DETENT_NOTICE_MS, thrustDetent } from "@/components/flightgame/controls/a320ControlFeel";
import PosterPart, { artFit, type ArtFit } from "@/components/flightgame/controls/PosterPart";
import { ART_TALL, DETENT_CAPTURE, DRAWN_Y, gripAt, levers, plate, posAt, WARP } from "@/components/flightgame/controls/ThrustLever";
import { detent } from "@/components/flightgame/haptics";
import { MOVING } from "@/components/flightgame/pfd/live";
import { COLORS, PFD_FONT_BOLD, RADIUS, UI } from "@/components/flightgame/theme";
import type { Side } from "@/sim/efato/technique";

import { atIdle, goesBack, type Held, type LeverMode } from "./levers";

// Taken, moved and let go of from elsewhere.
export type LeversHandle = { take: (side: Side) => void; move: (t: number) => void; drop: () => void };
type Props = {
  ref?: Ref<LeversHandle>;
  width: number;
  height: number;
  left: SharedValue<number>; // where the two stand, 0 IDLE … 1 TOGA
  right: SharedValue<number>;
  leverCl: number;
  leverMct: number;
  mode: LeverMode;
  failed: Side;
  // The coach points at it: one lever, or the quadrant.
  highlight: Side | "BOTH" | null;
  onChange: (t: number) => void; // the live engine's lever, 0 IDLE … 1 TOGA
  onIdle: (side: Side) => void; // apart, one brought to IDLE
};

// Where the levers' picture parts, and the middle of each grip, in the
// poster's pixels.
const SPLIT = 240;
const GRIP = { L: 166, R: 312 } as const;
const NUMBER = 62;
const BACK_MS = 220;

function TwinLevers({ ref, width, height, left, right, leverCl, leverMct, mode, failed, highlight, onChange, onIdle }: Props) {
  const from = useSharedValue(0);
  const held = useSharedValue<Held>("BOTH");
  const reported = useSharedValue(false);
  const fit = artFit(ART_TALL, width, height, true);
  const sy = Math.max(fit.sy, 1e-3);

  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), DETENT_NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice]);
  const entered = useCallback((label: string, stop: boolean) => {
    detent(stop);
    setNotice(label);
  }, []);
  const emit = useCallback((t: number) => onChange(t), [onChange]);
  const idle = useCallback((side: Side) => onIdle(side), [onIdle]);

  // The failed engine's lever is at idle once the ECAM has it there,
  // whichever way the exercise got to it. There already as the ECAM asks for
  // it (both pulled back a moment early), it is reported.
  useEffect(() => {
    const dead = failed === "L" ? left : right;
    if (mode === "LIVE") dead.set(withTiming(0, { duration: BACK_MS }));
    else if (atIdle(mode, failed, failed, dead.get())) onIdle(failed);
  }, [mode, failed, left, right, onIdle]);

  const rules = useMemo(() => {
    const detents = [0, leverCl, leverMct, 1];
    const live: Side = failed === "L" ? "R" : "L";
    return {
      take: (near: Side) => {
        "worklet";
        held.set(mode === "TOGETHER" ? "BOTH" : mode === "LIVE" ? live : near);
        from.set((held.get() === "R" ? right : left).get());
        reported.set(false);
      },
      move: (raw: number) => {
        "worklet";
        // Both still held as the failed engine's is done: the live one goes on.
        const side = mode === "LIVE" && held.get() === "BOTH" ? live : held.get();
        const lever = side === "R" ? right : left;
        if (reported.get()) return; // at IDLE and said so: nothing more until it is let go
        let next = raw;
        for (const d of detents) if (Math.abs(raw - d) < DETENT_CAPTURE) next = d;
        if (next === lever.get()) return;
        if (detents.includes(next)) {
          const label = thrustDetent(next, leverCl, leverMct);
          if (label) scheduleOnRN(entered, label, next === 0 || next === 1);
        }
        lever.set(next);
        if (side === "BOTH") right.set(next);
        if (side !== failed) scheduleOnRN(emit, next);
        const said = atIdle(mode, side, failed, next);
        if (said) {
          reported.set(true);
          scheduleOnRN(idle, said);
        }
      },
      drop: () => {
        "worklet";
        const side = held.get();
        const lever = side === "R" ? right : left;
        const back = from.get();
        if (!goesBack(mode, side, failed, back, lever.get())) return;
        lever.set(withTiming(back, { duration: BACK_MS }));
        if (side !== failed) scheduleOnRN(emit, back);
      },
    };
  }, [mode, failed, leverCl, leverMct, left, right, from, held, reported, emit, idle, entered]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((e) => {
          "worklet";
          rules.take(e.x < width / 2 ? "L" : "R");
        })
        .onUpdate((e) => {
          "worklet";
          rules.move(Math.max(0, posAt(gripAt(from.get()) + e.translationY / sy)));
        })
        .onFinalize(() => {
          "worklet";
          rules.drop();
        }),
    [rules, width, sy, from]
  );
  useImperativeHandle(
    ref,
    () => ({
      take: (side) => scheduleOnUI(rules.take, side),
      move: (t) => scheduleOnUI(rules.move, t),
      drop: () => scheduleOnUI(rules.drop),
    }),
    [rules]
  );

  const leftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (gripAt(left.get()) - DRAWN_Y) * sy }] }));
  const rightStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (gripAt(right.get()) - DRAWN_Y) * sy }] }));

  // One lever: its half of the picture, and its engine's number on the grip.
  const lever = (side: Side, { s, sy: k, left: x, top }: ArtFit) => {
    const x0 = side === "L" ? 0 : SPLIT;
    const w = side === "L" ? SPLIT : ART_TALL.w - SPLIT;
    return (
      <Animated.View
        key={side}
        style={[MOVING, { position: "absolute", left: x + x0 * s, top, width: w * s, height: ART_TALL.h * k, overflow: "hidden" }, side === "L" ? leftStyle : rightStyle]}
      >
        <Image source={levers} resizeMode="stretch" style={{ position: "absolute", left: -x0 * s, width: ART_TALL.w * s, height: ART_TALL.h * k }} />
        <Text
          style={[
            styles.number,
            { left: (GRIP[side] - x0 - NUMBER) * s, width: 2 * NUMBER * s, top: DRAWN_Y * k - NUMBER * s * 0.62, fontSize: NUMBER * s, lineHeight: NUMBER * s * 1.24 },
          ]}
        >
          {side === "L" ? 1 : 2}
        </Text>
      </Animated.View>
    );
  };

  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityLabel={mode === "APART" ? "Thrust levers, apart: bring the failed engine's to idle" : "Thrust levers"}>
        <PosterPart width={width} height={height} art={ART_TALL} plate={plate} parts={[]} stretch warp={WARP}>
          {(f) => (
            <>
              {lever("L", f)}
              {lever("R", f)}
              {notice && (
                <View pointerEvents="none" style={styles.notice}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={styles.noticeText}>
                    {notice}
                  </Text>
                </View>
              )}
              {highlight && (
                <View
                  pointerEvents="none"
                  style={[styles.ring, { left: highlight === "R" ? width / 2 : 0, width: highlight === "BOTH" ? width : width / 2 }]}
                />
              )}
            </>
          )}
        </PosterPart>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  number: {
    position: "absolute",
    color: COLORS.white,
    fontFamily: PFD_FONT_BOLD,
    textAlign: "center",
    includeFontPadding: false,
  },
  notice: {
    position: "absolute",
    top: 4,
    left: 4,
    right: 4,
    alignItems: "center",
    borderRadius: RADIUS.sm,
    paddingVertical: 2,
    backgroundColor: UI.barGlass,
  },
  noticeText: {
    color: UI.text,
    fontSize: 11,
    fontWeight: "700",
  },
  ring: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderWidth: 3,
    borderColor: UI.coach,
    borderRadius: 10,
  },
});

// Memoised: the screen redraws ten times a second for the displays.
export default React.memo(TwinLevers);
