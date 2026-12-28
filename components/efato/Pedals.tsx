// The rudder pedals and the rudder trim of the engine failure practice.
//
// The pedals are a slide across the foot of the screen, measured from where
// the thumb lands (as the 3D cockpit's knob, controls/RudderKnob.tsx), so
// the thumb need not look for a knob; past full pedal the neutral point
// follows it. A deliberate upward stroke gives the gear order on positive
// climb or, with gear up, holds the trim switch in the direction of load.
// Come back down to stop the switch without giving up the pedal position.
//
// The trim runs while its L or R is held; RESET takes it back to zero.
import React, { useCallback, useEffect, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { pedalPosition, pedalTravel } from "./pedalInput";
import { stickLandmark } from "@/components/flightgame/controls/a320ControlFeel";
import Module from "@/components/flightgame/controls/Module";
import { detent, knobTick } from "@/components/flightgame/haptics";
import { MOVING } from "@/components/flightgame/pfd/live";
import { COLORS, EFIS, PFD_FONT, PFD_FONT_BOLD, RADIUS, UI } from "@/components/flightgame/theme";

// The thumb's slide to full pedal, pt.
const TRAVEL = 96;
const KNOB_W = 34;
const TRACK_PAD = 6;
const CAPTION_FROM = 260; // narrower, the knob would be on it

type PedalsProps = {
  width: number;
  height: number;
  // Where the rudder is, −1..1, right +: the game's, each frame. The
  // knob's own while a thumb is on it.
  at: SharedValue<number>;
  trim: SharedValue<number>;
  highlight: "L" | "R" | null; // the coach: the side to push
  onChange: (v: number) => void;
  onHold: (held: boolean) => void;
  onLift: (raised: boolean) => void;
  liftLabel: string; // what the upward stroke does now; "" for nothing
  captionSide: "L" | "R"; // the knob is on the other
};
export const Pedals = React.memo(function Pedals({
  width,
  height,
  at,
  trim,
  highlight,
  onChange,
  onHold,
  onLift,
  liftLabel,
  captionSide,
}: PedalsProps) {
  const travel = Math.min(TRAVEL, width * 0.43);
  const raised = useSharedValue(false);
  const baseY = useSharedValue(0);
  const canLift = useSharedValue(false);
  useEffect(() => {
    canLift.set(Boolean(liftLabel));
  }, [canLift, liftLabel]);
  const v = useSharedValue(0);
  const origin = useSharedValue(0);
  const touching = useSharedValue(false);
  const emit = useCallback((d: number) => onChange(d), [onChange]);
  const hold = useCallback(
    (held: boolean) => {
      if (held) knobTick();
      onHold(held);
    },
    [onHold]
  );
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin(() => {
          "worklet";
          v.set(at.get());
          origin.set(-pedalTravel(at.get()) * travel);
          baseY.set(0);
          touching.set(true);
          scheduleOnRN(hold, true);
        })
        .onUpdate((e) => {
          "worklet";
          // While steering, follow the thumb's natural arc. Only a new
          // upward motion after positive climb can issue an order.
          if (!raised.get() && !canLift.get()) baseY.set(e.translationY);
          const dy = e.translationY - baseY.get();
          if (dy < -30 && !raised.get()) {
            raised.set(true);
            scheduleOnRN(onLift, true);
          } else if (dy > -12 && raised.get()) {
            raised.set(false);
            scheduleOnRN(onLift, false);
          }
          // Avoid lateral drift during the upward reach. Rebase when
          // coming back so a diagonal stroke never steps the rudder.
          if (raised.get() || dy < -16) {
            origin.set(e.translationX - pedalTravel(v.get()) * travel);
            return;
          }
          origin.set(Math.max(e.translationX - travel, Math.min(e.translationX + travel, origin.get())));
          const d = pedalPosition((e.translationX - origin.get()) / travel);
          if (d === v.get()) return;
          if (stickLandmark(v.get(), d)) scheduleOnRN(detent, Math.abs(d) === 1);
          v.set(d);
          scheduleOnRN(emit, d);
        })
        .onFinalize(() => {
          "worklet";
          if (raised.get()) scheduleOnRN(onLift, false);
          raised.set(false);
          touching.set(false);
          scheduleOnRN(hold, false);
        }),
    [at, baseY, canLift, emit, hold, onLift, origin, raised, touching, travel, v]
  );
  const reach = (width - KNOB_W - 2 * TRACK_PAD) / 2;
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: (touching.get() ? v.get() : at.get()) * reach }] }));
  const mark = useAnimatedStyle(() => ({ transform: [{ translateX: trim.get() * reach }] }));
  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.pedals, { width, height }]}
        accessible
        accessibilityLabel={`Rudder pedals. Slide left or right and hold. ${liftLabel}`}
      >
        <Text style={[styles.side, styles.sideLeft]}>L</Text>
        <Text style={[styles.side, styles.sideRight]}>R</Text>
        {width >= CAPTION_FROM && (
          <Text style={[styles.caption, captionSide === "L" ? styles.captionLeft : styles.captionRight]} numberOfLines={1}>
            {liftLabel || "‹ RUDDER ›"}
          </Text>
        )}
        <View style={[styles.centre, { height: height * 0.4 }]} />
        {highlight && <View pointerEvents="none" style={[styles.push, highlight === "L" ? styles.pushLeft : styles.pushRight]} />}
        <Animated.View style={[MOVING, styles.knob, { height: height - 2 * TRACK_PAD }, knob]}>
          <View style={styles.rib} />
          <View style={styles.rib} />
          <View style={styles.rib} />
        </Animated.View>
        <Animated.View style={[MOVING, styles.trimMark, mark]} />
      </View>
    </GestureDetector>
  );
});

// --- The trim ---

type TrimProps = {
  width: number;
  height: number;
  deg: number; // the rudder's, for the window, right +
  off: boolean; // the AP trims for itself
  highlight: "L" | "R" | null;
  onRun: (dir: -1 | 0 | 1) => void;
  onReset: (held: boolean) => void;
};

export const RudderTrim = React.memo(function RudderTrim({ width, height, deg, off, highlight, onRun, onReset }: TrimProps) {
  const wide = width > height * 1.35; // landscape: the window beside the switch
  const low = !wide && height < 126; // a short phone: each arrow beside its letter
  // Kept from render to render: the window changes while a switch is held.
  const runLeft = useCallback((held: boolean) => onRun(held ? -1 : 0), [onRun]);
  const runRight = useCallback((held: boolean) => onRun(held ? 1 : 0), [onRun]);
  const windowH = wide ? height - 24 : Math.max(20, height * 0.19);
  const text = `${Math.abs(deg) < 0.05 ? "" : deg < 0 ? "L" : "R"}${Math.abs(deg).toFixed(1)}`;
  return (
    <Module width={width} height={height} padding={7}>
      <View style={[styles.trim, wide && styles.trimWide]}>
        <View style={wide ? styles.windowSide : styles.windowTop}>
          <Text style={[styles.trimCaption, wide && styles.trimCaptionSide]} numberOfLines={1}>
            RUD TRIM
          </Text>
          <View style={[styles.window, { height: Math.min(30, windowH) }]}>
            <Text style={[styles.windowText, off && styles.windowOff]} numberOfLines={1} adjustsFontSizeToFit>
              {text}
            </Text>
          </View>
        </View>
        <View style={styles.switches}>
          <View style={styles.switchRow}>
            <Hold label="Rudder trim left" lit={highlight === "L"} beside={low} off={off} onHold={runLeft}>
              <Text style={styles.switchText}>L</Text>
              <View style={[styles.arrow, styles.arrowLeft]} />
            </Hold>
            <Hold label="Rudder trim right" lit={highlight === "R"} beside={low} off={off} onHold={runRight}>
              <Text style={styles.switchText}>R</Text>
              <View style={[styles.arrow, styles.arrowRight]} />
            </Hold>
          </View>
          <Hold label="Rudder trim reset" small off={off} onHold={onReset}>
            <Text style={styles.resetText}>RESET</Text>
          </Hold>
        </View>
      </View>
    </Module>
  );
});

// A pushbutton of the cockpit that acts for as long as it is held.
function Hold({
  label,
  lit = false,
  small = false,
  beside = false,
  off,
  onHold,
  children,
}: {
  label: string;
  lit?: boolean;
  small?: boolean;
  beside?: boolean;
  off: boolean;
  onHold: (held: boolean) => void;
  children: React.ReactNode;
}) {
  const down = useSharedValue(false);
  const set = useCallback(
    (held: boolean) => {
      if (held) detent();
      onHold(held);
    },
    [onHold]
  );
  const press = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!off)
        .minDistance(0)
        .hitSlop(small ? 4 : 2)
        .onBegin(() => {
          "worklet";
          down.set(true);
          scheduleOnRN(set, true);
        })
        .onFinalize(() => {
          "worklet";
          down.set(false);
          scheduleOnRN(set, false);
        }),
    [down, off, set, small]
  );
  const face = useAnimatedStyle(() => ({ opacity: down.get() ? 0.55 : 1 }));
  return (
    <GestureDetector gesture={press}>
      <Animated.View style={[small ? styles.reset : styles.switch, beside && styles.beside, lit && styles.lit, off && styles.off, face]} accessible accessibilityRole="button" accessibilityLabel={label}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pedals: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS.md,
    backgroundColor: EFIS.panel,
    borderWidth: 1,
    borderColor: UI.glassEdge,
    overflow: "hidden",
  },
  // Beside its L or its R, clear of the knob.
  caption: {
    position: "absolute",
    color: UI.label,
    fontFamily: PFD_FONT,
    fontSize: 11,
    letterSpacing: 1,
  },
  captionLeft: { left: 32 },
  captionRight: { right: 32 },
  side: {
    position: "absolute",
    color: UI.label,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 15,
  },
  sideLeft: { left: 10 },
  sideRight: { right: 10 },
  centre: {
    position: "absolute",
    width: 2,
    backgroundColor: UI.dotOff,
  },
  push: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: "50%",
    borderWidth: 3,
    borderColor: UI.coach,
    borderRadius: RADIUS.md,
  },
  pushLeft: { left: 0 },
  pushRight: { right: 0 },
  trimMark: {
    position: "absolute",
    bottom: 0,
    width: 4,
    height: 12,
    borderRadius: 2,
    backgroundColor: COLORS.cyan,
  },
  knob: {
    position: "absolute",
    width: KNOB_W,
    borderRadius: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: UI.knobEdge,
    opacity: 0.94,
  },
  rib: {
    width: 2,
    height: "50%",
    borderRadius: 1,
    backgroundColor: UI.knobEdge,
  },
  trim: {
    flex: 1,
    gap: 5,
  },
  trimWide: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  windowTop: {
    gap: 2,
  },
  windowSide: {
    width: "38%",
    justifyContent: "center",
    gap: 4,
  },
  trimCaption: {
    color: COLORS.white,
    fontFamily: PFD_FONT,
    fontSize: 10,
    textAlign: "center",
  },
  trimCaptionSide: {
    fontSize: 8.5,
  },
  window: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    backgroundColor: COLORS.black,
  },
  windowText: {
    color: COLORS.green,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 15,
  },
  windowOff: {
    color: COLORS.grey,
  },
  switches: {
    flex: 1,
    gap: 5,
  },
  switchRow: {
    flex: 1,
    flexDirection: "row",
    gap: 5,
  },
  switch: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderRadius: RADIUS.sm,
    backgroundColor: UI.knob,
    borderWidth: 1,
    borderColor: UI.knobEdge,
  },
  beside: {
    flexDirection: "row",
    gap: 5,
  },
  switchText: {
    color: COLORS.white,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 16,
  },
  arrow: {
    width: 0,
    height: 0,
    borderTopWidth: 5,
    borderBottomWidth: 5,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
  },
  arrowLeft: {
    borderRightWidth: 8,
    borderRightColor: COLORS.white,
  },
  arrowRight: {
    borderLeftWidth: 8,
    borderLeftColor: COLORS.white,
  },
  reset: {
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    backgroundColor: UI.knob,
    borderWidth: 1,
    borderColor: UI.knobEdge,
  },
  resetText: {
    color: COLORS.white,
    fontFamily: PFD_FONT,
    fontSize: 10,
  },
  lit: {
    borderWidth: 2,
    borderColor: UI.coach,
  },
  off: {
    opacity: 0.45,
  },
});
