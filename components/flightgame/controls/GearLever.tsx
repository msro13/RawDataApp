// Landing gear lever, from the A350 cockpit poster: the L/G placard with
// the wheel-shaped knob, up or down. The DOWN arrow holds the red arrow light
// (L/G GEAR NOT DOWN). Tap the placard to move the lever, or drag it up or
// down. GearLights is the LDG GEAR indicator: green ▼ down and locked, red
// UNLK in transit.
import React, { useEffect, useMemo, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import { alpha, COLORS } from "@/components/flightgame/theme";

import Caption, { CAPTION_H } from "./Caption";
import PosterPart, { type Art } from "./PosterPart";

type Props = {
  width: number;
  height: number;
  down: boolean; // lever position
  warning: boolean; // L/G GEAR NOT DOWN
  onChange: (down: boolean) => void;
  caption?: boolean; // the position in words under the lever (Caption.tsx)
};

const DRAG_PX = 8;
const CAPTION_GAP = 2;
const RED_LIT = COLORS.red;
// The lights unlit: a trace of their colour behind the glass.
const UNLIT = 0.08;
// Poster pixels on the canvas (the poster draws the lever down): the knob
// moves up by KNOB_UP; the shaft shows only with the lever down. ARROW is the
// black inside of the DOWN arrow: shaft x0, x1, y0, y1, then the head.
// The frame is the placard itself, plus room for the knob's tyres below
// it with the lever down.
export const GEAR_ART: Art = { w: 264, h: 462, frame: [8, 14, 242, 418] };
const KNOB_UP = -180;
const ARROW = { shaft: [165, 177, 289, 336], head: [159, 183, 334, 355] };
export const GEAR_PICTURES = {
  plate: require("@/assets/pedestal/slate/gear_plate.png"),
  knob: require("@/assets/pedestal/gear_knob.png"),
  shaft: require("@/assets/pedestal/gear_shaft.png"),
};
const { plate, knob, shaft } = GEAR_PICTURES;

// Height of the placard drawn across a column this wide.
export function gearPlacardHeight(width: number): number {
  const [x0, y0, x1, y1] = GEAR_ART.frame;
  return (width * (y1 - y0)) / (x1 - x0);
}

function GearLever({ width, height, down, warning, onChange, caption = false }: Props) {
  const artH = caption ? height - CAPTION_H : height;
  // The latest props, for the gesture's callbacks (set after each render:
  // a ref is not to be written while rendering).
  const downRef = useRef(down);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    downRef.current = down;
    onChangeRef.current = onChange;
  });

  // The gesture hook's API (react-native-gesture-handler 3): its callbacks
  // run on touches, never while rendering, which the React hooks rules can
  // see (the builder API's chain hid it). One config for the lever's life.
  const pan = usePanGesture(
    useMemo(
      () => ({
        runOnJS: true,
        minDistance: 0,
        hitSlop: 8,
        onDeactivate: (e: { translationY: number }) => {
          const next =
            e.translationY > DRAG_PX ? true : e.translationY < -DRAG_PX ? false : !downRef.current;
          if (next === downRef.current) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onChangeRef.current(next);
        },
      }),
      []
    )
  );

  const parts = down
    ? [{ source: shaft, shift: 0 }, { source: knob, shift: 0 }]
    : [{ source: knob, shift: KNOB_UP }];

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height }}>
        <PosterPart width={width} height={artH} art={GEAR_ART} plate={plate} parts={parts}>
          {({ s, left, top }) => {
            if (!warning) return null;
            const [sx0, sx1, sy0, sy1] = ARROW.shaft;
            const [hx0, hx1, hy0, hy1] = ARROW.head;
            return (
              <>
                <View
                  style={[
                    styles.light,
                    { left: left + sx0 * s, top: top + sy0 * s, width: (sx1 - sx0) * s, height: (sy1 - sy0) * s },
                  ]}
                />
                <View
                  style={[
                    styles.head,
                    {
                      left: left + hx0 * s,
                      top: top + hy0 * s,
                      borderLeftWidth: ((hx1 - hx0) / 2) * s,
                      borderRightWidth: ((hx1 - hx0) / 2) * s,
                      borderTopWidth: (hy1 - hy0) * s,
                    },
                  ]}
                />
              </>
            );
          }}
        </PosterPart>
        {caption && (
          <Caption text={down ? "GEAR DN" : "GEAR UP"} color={warning ? COLORS.red : down ? COLORS.green : COLORS.white} width={width} />
        )}
      </View>
    </GestureDetector>
  );
}

// The LDG GEAR indicator's sizes for a given width: the caption, then the
// three units.
function lightsLayout(width: number) {
  const unitW = Math.min(20, (width - 6) / 3);
  const unitH = unitW * 1.2;
  const font = Math.max(6, unitW * 0.3);
  const caption = Math.max(7, font * 1.05);
  return { unitW, unitH, font, caption, height: caption * 1.15 + CAPTION_GAP + unitH };
}

export const gearLightsHeight = (width: number) => lightsLayout(width).height;

export function GearLights({ width, gearPos }: { width: number; gearPos: number }) {
  const locked = gearPos >= 1;
  const unlocked = gearPos > 0 && gearPos < 1;
  const { unitW, unitH, font, caption } = lightsLayout(width);
  return (
    <View style={styles.lights}>
      <Text style={[styles.caption, { fontSize: caption, lineHeight: caption * 1.15 }]}>LDG GEAR</Text>
      <View style={styles.units}>
        {["L", "N", "R"].map((g) => (
          <View key={g} style={[styles.unit, { width: unitW, height: unitH }]}>
            <Text style={[styles.unlk, { fontSize: font, color: unlocked ? RED_LIT : alpha(RED_LIT, UNLIT) }]}>UNLK</Text>
            <View
              style={[
                styles.tri,
                {
                  borderLeftWidth: unitW * 0.28,
                  borderRightWidth: unitW * 0.28,
                  borderTopWidth: unitH * 0.34,
                  borderTopColor: locked ? COLORS.green : alpha(COLORS.green, UNLIT),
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
  light: {
    position: "absolute",
    backgroundColor: RED_LIT,
    boxShadow: `0px 0px 6px ${alpha(RED_LIT, 0.95)}`,
  },
  head: {
    position: "absolute",
    width: 0,
    height: 0,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: RED_LIT,
  },
  lights: {
    alignItems: "center",
  },
  caption: {
    color: "#f2f4f6",
    fontWeight: "800",
    marginBottom: CAPTION_GAP,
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
