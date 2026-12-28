// The landing gear lever and the flaps lever of the engine failure practice
// (28 Dec 2026, the user: "place a landing gear lever and a flaps lever. Even
// if it is not controlled by the pilot flying, but at least it's a good
// visual feedback"): the pilot monitoring moves them on the pilot flying's
// word, so they show, and take no touches. The flight game's own levers
// (controls/GearLever.tsx, FlapsLever.tsx), each going to its new place as
// it is moved, with the gear's lights over its lever: green down and locked,
// red on its way.
import React, { useMemo } from "react";
import { Image, type ImageSourcePropType, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import Caption, { CAPTION_H } from "@/components/flightgame/controls/Caption";
import { FLAPS_PICTURES, Gate, HANDLE_H, HANDLE_W, SLOT_X } from "@/components/flightgame/controls/FlapsLever";
import { flapsArt } from "@/components/flightgame/controls/flapsArt";
import { GEAR_ART, GEAR_PICTURES } from "@/components/flightgame/controls/GearLever";
import Module from "@/components/flightgame/controls/Module";
import PosterPart from "@/components/flightgame/controls/PosterPart";
import { sameProps } from "@/components/flightgame/pfd/prims";
import { alpha, COLORS, PFD_FONT_BOLD } from "@/components/flightgame/theme";

const PAD = 5;
const GAP = 5;
const MOVE_MS = 700; // a lever moved by hand
const TITLE_H = 13;
const LIGHTS_H = 17;
type Box = readonly [number, number, number, number];
// On the gear lever's canvas, poster pixels: x0, y0, x1, y1.
const KNOB: Box = [64, 313, 108, 417];
const SHAFT: Box = [76, 263, 97, 314];

type Props = {
  width: number;
  height: number;
  gearDown: boolean; // its lever
  gearPos: number; // the gear itself, 1 down and locked
  flaps: number; // the lever, 0 to 4
};

function ConfigLevers({ width, height, gearDown, gearPos, flaps }: Props) {
  const w = (width - 2 * (PAD + 1) - GAP) / 2;
  const h = height - 2 * (PAD + 1);
  const gear = gearPos >= 1 ? "down and locked" : gearPos <= 0 ? "up" : "moving";
  return (
    <Module width={width} height={height} padding={PAD}>
      <View
        pointerEvents="none"
        style={styles.row}
        accessible
        accessibilityLabel={`Landing gear lever ${gearDown ? "down" : "up"}, gear ${gear}. Flaps lever ${flaps}.`}
      >
        <Gear width={w} height={h} down={gearDown} gearPos={gearPos} />
        <Flaps width={w} height={h} at={flaps} />
      </View>
    </Module>
  );
}

// The poster's wheel and its shaft, cut from their canvas and drawn larger
// than the game's lever has them: here the plate round them is left out.
function Cut({ source, box, s, style }: { source: ImageSourcePropType; box: Box; s: number; style: object }) {
  const [x0, y0, x1, y1] = box;
  return (
    <View style={[styles.cut, { width: (x1 - x0) * s, height: (y1 - y0) * s }, style]}>
      <Image
        source={source}
        resizeMode="stretch"
        style={{ width: GEAR_ART.w * s, height: GEAR_ART.h * s, marginLeft: -x0 * s, marginTop: -y0 * s }}
      />
    </View>
  );
}

function Gear({ width, height, down, gearPos }: { width: number; height: number; down: boolean; gearPos: number }) {
  const locked = gearPos >= 1;
  const moving = gearPos > 0 && gearPos < 1;
  const slotH = height - TITLE_H - LIGHTS_H - CAPTION_H;
  const s = Math.min((slotH * 0.5) / (KNOB[3] - KNOB[1]), (width - 10) / (KNOB[2] - KNOB[0]));
  const knobW = (KNOB[2] - KNOB[0]) * s;
  const travelH = slotH - (KNOB[3] - KNOB[1]) * s;
  return (
    <View style={{ width, height }}>
      <Text style={styles.title}>L/G</Text>
      <View style={styles.lights}>
        {["L", "N", "R"].map((g) => (
          <View key={g} style={styles.light}>
            <View style={[styles.triangle, !locked && styles.dark]} />
            <View style={[styles.unlocked, !moving && styles.dark]} />
          </View>
        ))}
      </View>
      <View style={[styles.slot, { width: knobW + 6, height: slotH }]}>
        <Animated.View style={travel(down ? travelH : 0)}>
          <Cut
            source={GEAR_PICTURES.shaft}
            box={SHAFT}
            s={s}
            style={{ position: "absolute", left: (SHAFT[0] - KNOB[0]) * s, top: (SHAFT[1] - KNOB[1]) * s }}
          />
          <Cut source={GEAR_PICTURES.knob} box={KNOB} s={s} style={{}} />
        </Animated.View>
      </View>
      <Caption text={down ? "DOWN" : "UP"} color={moving ? COLORS.amber : down ? COLORS.green : COLORS.white} width={width} />
    </View>
  );
}

function Flaps({ width, height, at }: { width: number; height: number; at: number }) {
  const artH = height - TITLE_H - CAPTION_H;
  const shape = useMemo(() => flapsArt(width, artH, true), [width, artH]);
  return (
    <View style={{ width, height }}>
      <Text style={styles.title} numberOfLines={1}>
        FLAPS
      </Text>
      <PosterPart width={width} height={artH} art={shape.art} plate={FLAPS_PICTURES.plate} parts={[]} warp={shape.warp}>
        {(fit) => (
          <>
            <Gate fit={fit} shape={shape} />
            <Animated.View
              style={[
                styles.abs,
                {
                  left: fit.left + (SLOT_X - HANDLE_W / 2) * fit.s,
                  top: fit.top - (HANDLE_H / 2) * fit.s,
                  width: HANDLE_W * fit.s,
                  height: HANDLE_H * fit.s,
                },
                travel(shape.gateY(at) * fit.s),
              ]}
            >
              <Image source={FLAPS_PICTURES.handle} resizeMode="stretch" style={styles.whole} />
            </Animated.View>
          </>
        )}
      </PosterPart>
      <Caption text={String(at)} color={COLORS.white} width={width} />
    </View>
  );
}

const travel = (y: number) => ({ transform: [{ translateY: y }], transitionProperty: "transform" as const, transitionDuration: MOVE_MS });

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: GAP,
  },
  title: {
    height: TITLE_H,
    color: COLORS.white,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 9,
    lineHeight: 11,
    textAlign: "center",
  },
  lights: {
    height: LIGHTS_H,
    flexDirection: "row",
    justifyContent: "center",
    gap: 2,
  },
  light: {
    width: 11,
    height: 13,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: alpha(COLORS.white, 0.2),
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "space-evenly",
  },
  triangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderTopWidth: 5,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: COLORS.green,
  },
  unlocked: {
    width: 7,
    height: 2,
    backgroundColor: COLORS.red,
  },
  dark: {
    opacity: 0.12,
  },
  // Clipped: with the lever up, its shaft is out of sight behind the panel.
  slot: {
    overflow: "hidden",
    alignSelf: "center",
    alignItems: "center",
    borderRadius: 4,
    backgroundColor: COLORS.black,
    boxShadow: `inset 0px 2px 4px ${COLORS.black}, 0px 0px 0px 1px ${alpha(COLORS.white, 0.14)}`,
  },
  cut: {
    overflow: "hidden",
  },
  abs: {
    position: "absolute",
  },
  whole: {
    width: "100%",
    height: "100%",
  },
});

// Drawn again only as one of them moves, not with every display's change.
export default React.memo(ConfigLevers, sameProps);
