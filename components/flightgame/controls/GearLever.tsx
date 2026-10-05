// A320 landing gear lever on its placard: a slot with the wheel-shaped knob,
// UP and DOWN arrows, and the red arrow that lights with L/G GEAR NOT DOWN.
// Tap the placard to move the lever, or drag it up or down. GearLights is
// the LDG GEAR indicator: green ▼ down and locked, red UNLK in transit.
import React, { useMemo, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { INSET, PLACARD, ROD, SHADOW, gradient } from "./pedestal";

type Props = {
  width: number;
  height: number;
  down: boolean; // lever position
  warning: boolean; // L/G GEAR NOT DOWN
  onChange: (down: boolean) => void;
};

const DRAG_PX = 8;
const INK = "#f7f9fb"; // white placard ink
const PLACARD_FILL = "#a9b8cb";
const RED_LIT = "#ff3b30";
const RED_OFF = "#4a1d1a";
const TYRE = gradient(
  "linear-gradient(90deg, #050506 0%, #2b2e33 35%, #3c4046 50%, #1a1c1f 75%, #050506 100%)",
  "#16181b"
);

// A triangle with its tip at (cx, tipY), pointing up or down.
function Tri({ cx, tipY, base, height, up, color }: { cx: number; tipY: number; base: number; height: number; up: boolean; color: string }) {
  return (
    <View
      style={{
        position: "absolute",
        left: cx - base / 2,
        top: up ? tipY : tipY - height,
        width: 0,
        height: 0,
        borderLeftWidth: base / 2,
        borderRightWidth: base / 2,
        borderLeftColor: "transparent",
        borderRightColor: "transparent",
        ...(up
          ? { borderBottomWidth: height, borderBottomColor: color }
          : { borderTopWidth: height, borderTopColor: color }),
      }}
    />
  );
}

// An outlined arrow in a w × h box: white ink, `fill` inside.
function HollowArrow({ x, y, w, h, up, fill, glow }: { x: number; y: number; w: number; h: number; up: boolean; fill: string; glow?: boolean }) {
  const t = 1.6; // line width
  const head = w * 0.8;
  const shaftW = w * 0.44;
  const innerBase = w - 2.6 * t;
  const innerHead = innerBase * 0.8;
  // Up: head on top; down: the same drawing upside down.
  const tipY = up ? 0 : h;
  const baseY = up ? head : h - head;
  const s = up ? 1 : -1;
  const shaftTop = up ? baseY - 1 : 0;
  const shaftBottom = up ? h : baseY + 1;
  const innerTop = up ? baseY - t - 0.5 : t;
  const innerBottom = up ? h - t : baseY + t + 0.5;
  return (
    <View style={{ position: "absolute", left: x - w / 2, top: y, width: w, height: h }}>
      <Tri cx={w / 2} tipY={tipY} base={w} height={head} up={up} color={INK} />
      <View
        style={{
          position: "absolute",
          left: (w - shaftW) / 2,
          width: shaftW,
          top: shaftTop,
          height: shaftBottom - shaftTop,
          backgroundColor: INK,
        }}
      />
      <Tri cx={w / 2} tipY={baseY - s * t - s * innerHead} base={innerBase} height={innerHead} up={up} color={fill} />
      <View
        style={[
          {
            position: "absolute",
            left: (w - shaftW) / 2 + t,
            width: shaftW - 2 * t,
            top: innerTop,
            height: innerBottom - innerTop,
            backgroundColor: fill,
          },
          glow && ({ boxShadow: "0px 0px 6px rgba(255, 59, 48, 0.95)" } as object),
        ]}
      />
    </View>
  );
}

function GearLever({ width: W, height: H, down, warning, onChange }: Props) {
  const downRef = useRef(down);
  downRef.current = down;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .hitSlop(8)
        .onEnd((e) => {
          const next =
            e.translationY > DRAG_PX ? true : e.translationY < -DRAG_PX ? false : !downRef.current;
          if (next === downRef.current) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onChangeRef.current(next);
        }),
    []
  );

  const slotX = W * 0.3;
  const slotW = Math.max(7, W * 0.12);
  const slotTop = H * 0.1;
  const slotBottom = H * 0.9;
  const knobY = down ? H * 0.77 : H * 0.23;
  const tyreW = Math.max(8, W * 0.165);
  const tyreH = Math.max(18, H * 0.19);
  const shaftW = Math.max(4, slotW * 0.55);
  const font = Math.max(7, Math.min(9.5, W * 0.14));
  const arrowW = Math.max(13, W * 0.28);
  const arrowX = W * 0.7;
  const treads = [0.22, 0.4, 0.6, 0.78];

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.placard, PLACARD, { width: W, height: H }]}>
        <View style={styles.shine} />
        {[4, H - 9].map((y) => (
          <View key={y} style={[styles.screw, { left: 4, top: y }]}>
            <View style={styles.screwSlot} />
          </View>
        ))}
        <Text style={[styles.ink, { fontSize: font, lineHeight: font * 1.1, top: H * 0.035, left: arrowX - 14, width: 28 }]}>UP</Text>
        <HollowArrow x={arrowX} y={H * 0.14} w={arrowW} h={H * 0.29} up fill={PLACARD_FILL} />
        {/* The DOWN arrow holds the red arrow light: L/G GEAR NOT DOWN. */}
        <HollowArrow
          x={arrowX}
          y={H * 0.53}
          w={arrowW}
          h={H * 0.32}
          up={false}
          fill={warning ? RED_LIT : RED_OFF}
          glow={warning}
        />
        <Text style={[styles.ink, { fontSize: font * 0.85, lineHeight: font, top: H * 0.885, left: arrowX - 20, width: 40 }]}>DOWN</Text>

        <View
          style={[
            styles.slot,
            INSET,
            { left: slotX - slotW / 2, width: slotW, top: slotTop, height: slotBottom - slotTop },
          ]}
        />
        {/* Lever: a chrome shaft from the pivot to the wheel-shaped knob. */}
        <View
          style={[
            styles.shaft,
            ROD,
            {
              left: slotX - shaftW / 2,
              width: shaftW,
              top: Math.min(knobY, H / 2),
              height: Math.abs(knobY - H / 2),
              borderRadius: shaftW / 2,
            },
          ]}
        />
        {[-1, 1].map((side) => (
          <View
            key={side}
            style={[
              styles.tyre,
              TYRE,
              SHADOW,
              {
                left: slotX + (side < 0 ? -tyreW - 0.5 : 0.5),
                top: knobY - tyreH / 2,
                width: tyreW,
                height: tyreH,
                borderRadius: tyreW * 0.45,
              },
            ]}
          >
            {treads.map((f) => (
              <View key={f} style={[styles.tread, { top: tyreH * f }]} />
            ))}
          </View>
        ))}
        <View
          style={[
            styles.hub,
            ROD,
            { left: slotX - tyreW * 0.55, width: tyreW * 1.1, top: knobY - 2, height: 4 },
          ]}
        />
      </View>
    </GestureDetector>
  );
}

export function GearLights({ width, gearPos }: { width: number; gearPos: number }) {
  const locked = gearPos >= 1;
  const unlocked = gearPos > 0 && gearPos < 1;
  const unitW = Math.min(22, (width - 8) / 3);
  const unitH = unitW * 1.25;
  const font = Math.max(6, unitW * 0.3);
  return (
    <View style={styles.lights}>
      <Text style={[styles.caption, { fontSize: Math.max(7, font * 1.05) }]}>LDG GEAR</Text>
      <View style={styles.units}>
        {["L", "N", "R"].map((g) => (
          <View key={g} style={[styles.unit, { width: unitW, height: unitH }]}>
            <Text style={[styles.unlk, { fontSize: font, color: unlocked ? RED_LIT : "rgba(255,59,48,0.08)" }]}>UNLK</Text>
            <View
              style={[
                styles.tri,
                {
                  borderLeftWidth: unitW * 0.28,
                  borderRightWidth: unitW * 0.28,
                  borderTopWidth: unitH * 0.34,
                  borderTopColor: locked ? "#3fe05c" : "rgba(63,224,92,0.08)",
                },
              ]}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  placard: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#62738a",
    overflow: "hidden",
  },
  shine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
  },
  screw: {
    position: "absolute",
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#8a97a8",
    borderWidth: 0.5,
    borderColor: "#59667a",
    alignItems: "center",
    justifyContent: "center",
  },
  screwSlot: {
    width: 3,
    height: 0.8,
    backgroundColor: "#4d5663",
    transform: [{ rotate: "35deg" }],
  },
  ink: {
    position: "absolute",
    color: INK,
    fontWeight: "800",
    textAlign: "center",
    includeFontPadding: false,
    textShadowColor: "rgba(40, 50, 64, 0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  slot: {
    position: "absolute",
    backgroundColor: "#121417",
    borderRadius: 4,
  },
  shaft: {
    position: "absolute",
  },
  tyre: {
    position: "absolute",
    borderWidth: 1,
    borderColor: "#3b3f45",
    overflow: "hidden",
  },
  tread: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  hub: {
    position: "absolute",
    borderRadius: 1.5,
  },
  lights: {
    alignItems: "center",
  },
  caption: {
    color: "#f2f4f6",
    fontWeight: "800",
    marginBottom: 2,
    includeFontPadding: false,
  },
  units: {
    flexDirection: "row",
    gap: 3,
  },
  unit: {
    backgroundColor: "#0a0b0d",
    borderWidth: 1,
    borderColor: "#394049",
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  unlk: {
    fontWeight: "800",
    includeFontPadding: false,
  },
  tri: {
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(GearLever);
