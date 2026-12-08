// The integrated standby instrument (ISIS) on the A320's centre panel
// (FCOM DSC-34; the cockpit preparation checks its "IAS, altimeter readings,
// altimeter settings and attitude display", PRO-NOR-SOP-06 p.465): on its
// own probes, the standby pitot and static ports that ADR 3 shares, and its
// own inertial sensors. The UNRELIABLE SPEED drill shows it (8 Dec 2026,
// the user: "as realistic and professional as possible"): a speed on it
// that disagrees with the PFD is a cue the FCTM names, and the PNF confirms
// any discrepancy between the standby and the PFDs (FCTM AO-034 p.276-277).
// The attitude fills the screen, the airspeed scale on its left and the
// altitude scale on its right, each read in a yellow-framed window; the
// baro setting under the sphere. No Mach: the ISIS shows none below M 0.45
// in descent (PRO-SUP-34 p.895), and the drill flies below it.
//
// Drawn on a 1000-unit square with the PFD's primitives (no native
// graphics, so it ships over the air): the scales and the sphere move on
// the UI thread with the live values (live.ts: stbyKt, altFt, pitchDeg,
// bankDeg), the windows' digits at the HUD's rate.
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { ISIS } from "../theme";
import { MOVING, type PfdLiveValue, snap } from "./live";
import { Box, FillTri, Seg, Txt } from "./prims";
import { COLORS } from "./theme";

type Props = {
  size: number; // the instrument's side, bezel included
  live: PfdLiveValue;
  kt: number; // the standby airspeed: the window's digits, where the strip is drawn
  altFt: number;
};

// The bezel round the screen, and the screen's side (design units).
const BEZEL = 50;
const SW = 1000 - 2 * BEZEL;
// In the screen: the sphere's centre, level with the scales' windows.
const C = SW / 2;
const SPD_W = 232; // the airspeed scale, from the screen's left edge
const ALT_X = SW - 232; // the altitude scale, to its right edge
const PX_PER_KT = 6.5;
const PX_PER_FT = 0.5;
const PX_PER_DEG = 16;
const MIN_KT = 30; // the airspeed scale starts at 30 kt
const WIN_H = 160; // the windows' height
const SPEED_SIZE = 118; // the airspeed window's digits, the altitude's hundreds at most
const WIN_OVER = 16; // how far a window reaches past its scale, toward the sphere
const FRAME = 7; // the windows' yellow frame
// The sphere's group: large enough to cover the screen at any bank, the
// horizon pushed off by the pitch (±40° drawn).
const G = 2400;
const BANK_R = 290; // the bank scale's radius

// The airspeed scale's graduations, drawn around `base` (kt); C is the
// window's level, 0 kt at C on the strip.
const SpeedStrip = React.memo(function SpeedStrip({ k, base }: { k: number; base: number }) {
  const span = C / PX_PER_KT + 30;
  const marks: React.ReactNode[] = [];
  for (let v = Math.max(MIN_KT, Math.ceil((base - span) / 10) * 10); v <= base + span; v += 10) {
    const y = C - v * PX_PER_KT;
    marks.push(<Seg key={`t${v}`} k={k} x1={SPD_W - 36} y1={y} x2={SPD_W} y2={y} w={7} color={COLORS.white} />);
    if (v % 20 === 0) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={SPD_W - 50} y={y} size={92} color={COLORS.white} align="right">
          {String(v)}
        </Txt>
      );
    }
  }
  return <>{marks}</>;
});

// The altitude scale's graduations every 100 ft, numbered every 500 ft in
// hundreds, as the PFD's; drawn around `base` (ft).
const AltStrip = React.memo(function AltStrip({ k, base }: { k: number; base: number }) {
  const span = C / PX_PER_FT + 300;
  const marks: React.ReactNode[] = [];
  for (let v = Math.ceil((base - span) / 100) * 100; v <= base + span; v += 100) {
    const y = C - v * PX_PER_FT;
    marks.push(<Seg key={`t${v}`} k={k} x1={0} y1={y} x2={34} y2={y} w={7} color={COLORS.white} />);
    if (v % 500 === 0 && v >= 0) {
      marks.push(
        <Txt key={`l${v}`} k={k} x={48} y={y} size={88} color={COLORS.white}>
          {String(Math.round(v / 100)).padStart(3, "0")}
        </Txt>
      );
    }
  }
  return <>{marks}</>;
});

// The pitch scale in the horizon's frame: lines every 5°, the 10° ones
// numbered, either side of the horizon.
const Ladder = React.memo(function Ladder({ k }: { k: number }) {
  const c = G / 2;
  const lines: React.ReactNode[] = [];
  for (let d = -40; d <= 40; d += 5) {
    if (d === 0) continue;
    const y = c - d * PX_PER_DEG;
    const major = d % 10 === 0;
    const half = major ? 70 : 34;
    lines.push(<Seg key={`l${d}`} k={k} x1={c - half} y1={y} x2={c + half} y2={y} w={6} color={COLORS.white} />);
    if (major) {
      for (const side of [-1, 1]) {
        lines.push(
          <Txt key={`n${d}${side}`} k={k} x={c + side * (half + 40)} y={y} size={58} color={COLORS.white} align="center">
            {String(Math.abs(d))}
          </Txt>
        );
      }
    }
  }
  return <>{lines}</>;
});

export default function Isis({ size, live, kt, altFt }: Props) {
  const k = size / 1000;
  const horizon = useAnimatedStyle(() => {
    const v = live.get();
    const pitch = Math.max(-40, Math.min(40, v.pitchDeg));
    return { transform: [{ rotate: `${-v.bankDeg}deg` }, { translateY: pitch * PX_PER_DEG * k }] };
  });
  const roll = useAnimatedStyle(() => ({ transform: [{ rotate: `${-live.get().bankDeg}deg` }] }));
  const speedSlide = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, live.get().stbyKt) * PX_PER_KT * k }],
  }));
  const altSlide = useAnimatedStyle(() => ({ transform: [{ translateY: live.get().altFt * PX_PER_FT * k }] }));

  // The windows: the airspeed to the knot; the altitude to 20 ft, its
  // hundreds large and the last two digits small, as on the PFD's drum.
  const ktShown = String(Math.max(MIN_KT, Math.round(kt)));
  const alt20 = Math.max(0, Math.round(altFt / 20) * 20);
  const altBig = String(Math.floor(alt20 / 100));
  const altSmall = String(alt20 % 100).padStart(2, "0");
  const smallSize = 72;
  const smallW = 2 * 0.635 * smallSize;
  const winW = SW - ALT_X + WIN_OVER;
  const bigSize = Math.min(SPEED_SIZE, (SW - ALT_X - 12 - smallW) / (altBig.length * 0.635));

  // The bank scale: white marks at 10°, 20° and 30° either side, a white
  // triangle at the top; the yellow roll index turns with the horizon.
  const bankMarks: React.ReactNode[] = [];
  for (const a of [-30, -20, -10, 10, 20, 30]) {
    const r = (a * Math.PI) / 180;
    const len = Math.abs(a) === 30 ? 44 : 28;
    bankMarks.push(
      <Seg
        key={a}
        k={k}
        x1={C + BANK_R * Math.sin(r)}
        y1={C - BANK_R * Math.cos(r)}
        x2={C + (BANK_R + len) * Math.sin(r)}
        y2={C - (BANK_R + len) * Math.cos(r)}
        w={6}
        color={COLORS.white}
      />
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={`Standby instrument: ${ktShown} knots, ${alt20} feet`}
      style={{
        width: size,
        height: size,
        borderRadius: 70 * k,
        backgroundColor: ISIS.bezel,
        borderWidth: Math.max(1, 6 * k),
        borderColor: ISIS.bezelEdge,
      }}
    >
      {/* The screws in the bezel's corners. */}
      {[
        [24, 24],
        [976, 24],
        [24, 976],
        [976, 976],
      ].map(([x, y]) => (
        <View
          key={`${x}${y}`}
          style={{
            position: "absolute",
            left: (x - 13) * k - Math.max(1, 6 * k),
            top: (y - 13) * k - Math.max(1, 6 * k),
            width: 26 * k,
            height: 26 * k,
            borderRadius: 13 * k,
            backgroundColor: ISIS.screw,
          }}
        />
      ))}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: BEZEL * k - Math.max(1, 6 * k),
          top: BEZEL * k - Math.max(1, 6 * k),
          width: SW * k,
          height: SW * k,
          borderRadius: 16 * k,
          backgroundColor: COLORS.black,
          overflow: "hidden",
        }}
      >
        {/* The sphere: sky, ground, the horizon and the pitch scale. */}
        <Animated.View
          style={[MOVING, { position: "absolute", left: (C - G / 2) * k, top: (C - G / 2) * k, width: G * k, height: G * k }, horizon]}
        >
          <Box k={k} x={0} y={0} w={G} h={G / 2} fill={COLORS.sky} />
          <Box k={k} x={0} y={G / 2} w={G} h={G / 2} fill={COLORS.ground} />
          <Seg k={k} x1={0} y1={G / 2} x2={G} y2={G / 2} w={6} color={COLORS.white} />
          <Ladder k={k} />
        </Animated.View>

        {/* The bank scale, fixed; the roll index turns with the horizon. */}
        {bankMarks}
        <FillTri k={k} x={C - 22} y={C - BANK_R - 40} w={44} h={36} dir="down" color={COLORS.white} />
        <Animated.View
          style={[MOVING, { position: "absolute", left: (C - BANK_R) * k, top: (C - BANK_R) * k, width: 2 * BANK_R * k, height: 2 * BANK_R * k }, roll]}
        >
          <FillTri k={k} x={BANK_R - 22} y={4} w={44} h={36} dir="up" color={COLORS.yellow} />
        </Animated.View>

        {/* The aircraft symbol: its wings and centre, black framed in yellow. */}
        <Box k={k} x={C - 130} y={C - 12} w={78} h={24} fill={COLORS.black} stroke={COLORS.yellow} sw={7} />
        <Box k={k} x={C + 52} y={C - 12} w={78} h={24} fill={COLORS.black} stroke={COLORS.yellow} sw={7} />
        <Box k={k} x={C - 14} y={C - 14} w={28} h={28} fill={COLORS.black} stroke={COLORS.yellow} sw={7} />

        {/* The airspeed scale and its window. */}
        <View style={{ position: "absolute", left: 0, top: 0, width: SPD_W * k, height: SW * k, backgroundColor: COLORS.tape, overflow: "hidden" }}>
          <Animated.View style={[MOVING, { position: "absolute", left: 0, top: 0, width: SPD_W * k, height: SW * k }, speedSlide]}>
            <SpeedStrip k={k} base={snap(Math.max(0, kt), 20)} />
          </Animated.View>
        </View>
        <Box k={k} x={-FRAME} y={C - WIN_H / 2} w={SPD_W + WIN_OVER + FRAME} h={WIN_H} fill={COLORS.black} stroke={COLORS.yellow} sw={FRAME} />
        <Txt k={k} x={(SPD_W + WIN_OVER) / 2} y={C} size={SPEED_SIZE} color={COLORS.white} align="center">
          {ktShown}
        </Txt>

        {/* The altitude scale and its window. */}
        <View
          style={{ position: "absolute", left: ALT_X * k, top: 0, width: (SW - ALT_X) * k, height: SW * k, backgroundColor: COLORS.tape, overflow: "hidden" }}
        >
          <Animated.View style={[MOVING, { position: "absolute", left: 0, top: 0, width: (SW - ALT_X) * k, height: SW * k }, altSlide]}>
            <AltStrip k={k} base={snap(altFt, 100)} />
          </Animated.View>
        </View>
        <Box k={k} x={ALT_X - WIN_OVER} y={C - WIN_H / 2} w={winW + FRAME} h={WIN_H} fill={COLORS.black} stroke={COLORS.yellow} sw={FRAME} />
        <Txt k={k} x={SW - 8 - smallW} y={C} size={bigSize} color={COLORS.white} align="right">
          {altBig}
        </Txt>
        <Txt k={k} x={SW - 8} y={C + 10} size={smallSize} color={COLORS.white} align="right">
          {altSmall}
        </Txt>

        {/* The baro setting in its box at the foot: the game flies QNH
            1013, as the PFD shows. */}
        <Box k={k} x={C - 96} y={SW - 112} w={192} h={112} fill={COLORS.black} />
        <Txt k={k} x={C} y={SW - 56} size={76} color={COLORS.cyan} align="center">
          1013
        </Txt>
      </View>
    </View>
  );
}
