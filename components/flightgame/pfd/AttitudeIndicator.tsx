// Airbus attitude sphere: sky and ground inside a circle cut by straight
// sides, a pitch scale shown only between two chords, a fixed bank scale
// with a roll index that turns with the horizon, heading marks and the
// selected heading or track (blue) on the horizon line, the fixed aircraft
// symbol, the flight director bars, the flight path vector ("bird") and,
// in TRK-FPA, the flight path director; the pitch limits' green "=" at
// +30° and −15°.
import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { MOVING, type PfdLiveValue, snap, unwrapDeg } from "./live";
import { Box, Poly, Seg, Txt } from "./prims";
import {
  CHORD_DY,
  COLORS,
  CX,
  CY,
  HDG_PX_PER_DEG,
  PITCH_PX_PER_DEG,
  SPHERE_HALF_W,
  SPHERE_R,
} from "./theme";

// The attitude, flight path and flight director orders move with `live`;
// the values here only choose what is drawn.
type Props = {
  k: number;
  live: PfdLiveValue;
  pitchDeg: number;
  headingDeg: number;
  bird: boolean; // the flight path vector shows
  fd: boolean; // the flight director bars show
  fpd?: boolean; // the flight path director shows (TRK-FPA)
  yawBar?: boolean; // ROLL OUT's yaw bar shows
  selTrackDeg?: number; // FCU selected heading or track
  risingGround?: boolean; // the radio height raises the ground (A320)
  tailStrikeDeg?: number; // the tail strike pitch limit, when it shows
  altLaw?: boolean; // alternate law: amber X's in place of the protections' green marks
  betaTarget?: boolean; // the sideslip index as the engine-out β target: blue
};

const R = SPHERE_R;
const HW = SPHERE_HALF_W;
const D = 2 * R;
// Size of the rotating sky/ground and pitch-scale groups: large enough to
// cover the sphere at any bank with the horizon pushed far off by pitch.
const G = 2800;
const LADDER_SPAN_DEG = 24; // pitch-scale lines drawn either side of the pitch

const deg2rad = (d: number) => (d * Math.PI) / 180;

// Flight director bars: half length, and how far they move (design units).
// The pitch bar moves with the pitch order on the pitch scale's scale, the
// roll bar this many units per degree of bank order (estimate).
const FD_HALF = 110;
const FD_MAX = 130;
const FD_ROLL_PX_PER_DEG = 3.5;
// The flight path director: its wings' half span and the gap the bird
// flies into; it turns by the bank order's difference, at most this much.
const FPD_HALF = 58;
const FPD_GAP = 20;
const FPD_MAX_ROLL_DEG = 30;
// The sideslip index's slide under the roll index (estimates): this many
// units a degree of sideslip, two of its own widths at most.
const SLIP_PX_PER_DEG = 9;
const SLIP_MAX = 110;
// The pitch limits (normal law: +30°, −15°; FCOM DSC-27, general A320
// knowledge): green "=" either side of the pitch scale's middle.
const PITCH_LIMITS_DEG = [30, -15];
const PITCH_LIMIT_X = 150;
// The selected heading or track on the horizon: a blue line up from it.
const SEL_TRACK_H = 60;

// Point at radius r from the sphere centre, `a` degrees right of vertical.
function polar(r: number, a: number): [number, number] {
  return [CX + r * Math.sin(deg2rad(a)), CY - r * Math.cos(deg2rad(a))];
}

// The rising ground (A32NX): the ground's top edge 0.1° of pitch below the
// horizon per foot of radio height, so it meets the horizon at touchdown;
// it rises no further than this far above the sphere's centre, and shows
// only once it has risen above its rest, this far below.
const GROUND_TOP_MIN = -198;
const GROUND_REST = 199;
// The tail strike pitch limit's amber V: half width and height.
const TAIL_V_HALF = 42;
const TAIL_V_H = 50;

// Drawn around pitchDeg (snapped to the 2.5° graduations), in the
// horizon's frame; with the tail strike limit's V at its pitch.
const PitchLadder = React.memo(function PitchLadder({
  k,
  pitchDeg,
  tailStrikeDeg,
}: {
  k: number;
  pitchDeg: number;
  tailStrikeDeg?: number;
}) {
  const c = G / 2;
  const lines: React.ReactNode[] = [];
  const lo = Math.ceil((pitchDeg - LADDER_SPAN_DEG) / 2.5) * 2.5;
  for (let d = lo; d <= pitchDeg + LADDER_SPAN_DEG; d += 2.5) {
    if (Math.abs(d) < 0.1 || Math.abs(d) > 90) continue;
    const y = c - d * PITCH_PX_PER_DEG;
    const major = Math.abs(d % 10) < 0.1;
    const medium = !major && Math.abs(d % 5) < 0.1;
    const half = major ? 56 : medium ? 30 : 16;
    lines.push(<Seg key={`l${d}`} k={k} x1={c - half} y1={y} x2={c + half} y2={y} w={4} color={COLORS.white} />);
    if (major) {
      const label = String(Math.abs(Math.round(d)));
      lines.push(
        <Txt key={`a${d}`} k={k} x={c - 101} y={y} size={25} color={COLORS.white} align="center">
          {label}
        </Txt>,
        <Txt key={`b${d}`} k={k} x={c + 101} y={y} size={25} color={COLORS.white} align="center">
          {label}
        </Txt>
      );
    }
  }
  for (const d of PITCH_LIMITS_DEG) {
    const y = c - d * PITCH_PX_PER_DEG;
    for (const side of [-1, 1]) {
      const x = c + side * PITCH_LIMIT_X;
      lines.push(
        <Seg key={`p${d}${side}a`} k={k} x1={x - 14} y1={y - 6} x2={x + 14} y2={y - 6} w={4} color={COLORS.green} />,
        <Seg key={`p${d}${side}b`} k={k} x1={x - 14} y1={y + 6} x2={x + 14} y2={y + 6} w={4} color={COLORS.green} />
      );
    }
  }
  if (tailStrikeDeg !== undefined) {
    const y = c - tailStrikeDeg * PITCH_PX_PER_DEG;
    lines.push(
      <Seg key="tsl" k={k} x1={c - TAIL_V_HALF} y1={y - TAIL_V_H} x2={c} y2={y} w={6} color={COLORS.amber} />,
      <Seg key="tsr" k={k} x1={c + TAIL_V_HALF} y1={y - TAIL_V_H} x2={c} y2={y} w={6} color={COLORS.amber} />
    );
  }
  return <>{lines}</>;
});

// Drawn around headingDeg (snapped to 10°) at fixed places, x growing with
// the heading; the caller slides them to the live heading.
const HorizonHeadingMarks = React.memo(function HorizonHeadingMarks({ k, headingDeg, selTrackDeg }: { k: number; headingDeg: number; selTrackDeg?: number }) {
  const c = G / 2;
  const marks: React.ReactNode[] = [];
  const first = Math.ceil((headingDeg - 45) / 10) * 10;
  for (let h = first; h <= headingDeg + 45; h += 10) {
    const x = c + h * HDG_PX_PER_DEG;
    marks.push(<Seg key={h} k={k} x1={x} y1={c} x2={x} y2={c + 14} w={3} color={COLORS.white} />);
  }
  // The selected heading or track, on the heading marks: with the bird's
  // tail on it the aircraft flies that track.
  // (Out of the sphere's sides, it is cut off.)
  if (selTrackDeg !== undefined) {
    const x = c + unwrapDeg(selTrackDeg, headingDeg) * HDG_PX_PER_DEG;
    marks.push(<Seg key="sel" k={k} x1={x} y1={c - SEL_TRACK_H} x2={x} y2={c} w={5} color={COLORS.cyan} />);
  }
  return <>{marks}</>;
});

// Redrawn only when the pitch scale or the heading marks need drawing
// around another value (see live.ts).
export default function AttitudeIndicator({ pitchDeg, headingDeg, ...rest }: Props) {
  // The V's pitch, rounded so the ladder redraws only when it changes.
  return (
    <Sphere
      {...rest}
      tailStrikeDeg={rest.tailStrikeDeg === undefined ? undefined : Math.round(rest.tailStrikeDeg * 10) / 10}
      pitchWin={snap(Math.max(-90, Math.min(90, pitchDeg)), 2.5)}
      headingWin={snap(headingDeg, 10)}
    />
  );
}

const Sphere = React.memo(function Sphere({
  k,
  live,
  pitchWin,
  headingWin,
  bird,
  fd,
  fpd = false,
  yawBar = false,
  selTrackDeg,
  risingGround,
  tailStrikeDeg,
  altLaw = false,
  betaTarget = false,
}: Omit<Props, "pitchDeg" | "headingDeg"> & { pitchWin: number; headingWin: number }) {
  // Not turned with the bank: the ground's top edge across the sphere.
  const groundStyle = useAnimatedStyle(() => {
    const v = live.get();
    const pitch = Math.max(-90, Math.min(90, v.pitchDeg));
    const top = Math.max(GROUND_TOP_MIN, (pitch + 0.1 * v.raFt) * PITCH_PX_PER_DEG);
    return { transform: [{ translateY: (top < GROUND_REST ? top : R + 10) * k }] };
  });
  const horizonStyle = useAnimatedStyle(() => {
    const v = live.get();
    const pitch = Math.max(-90, Math.min(90, v.pitchDeg));
    return { transform: [{ rotate: `${-v.bankDeg}deg` }, { translateY: pitch * PITCH_PX_PER_DEG * k }] };
  });
  // The heading marks drawn for headingWin, slid to the live heading.
  const marksStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -unwrapDeg(live.get().headingDeg, headingWin) * HDG_PX_PER_DEG * k }],
  }));
  const bankStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-live.get().bankDeg}deg` }] }));
  const slipStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.max(-SLIP_MAX, Math.min(SLIP_MAX, live.get().slipDeg * SLIP_PX_PER_DEG)) * k }],
  }));
  const fdPitchStyle = useAnimatedStyle(() => {
    const v = live.get();
    const pitch = Math.max(-90, Math.min(90, v.pitchDeg));
    return { transform: [{ translateY: -Math.max(-FD_MAX, Math.min(FD_MAX, (v.fdPitchDeg - pitch) * PITCH_PX_PER_DEG)) * k }] };
  });
  const fdBankStyle = useAnimatedStyle(() => {
    const v = live.get();
    return { transform: [{ translateX: Math.max(-FD_MAX, Math.min(FD_MAX, (v.fdBankDeg - v.bankDeg) * FD_ROLL_PX_PER_DEG)) * k }] };
  });
  // Flight path vector, in the horizon's frame: its flight path angle above
  // or below the horizon, and across, the drift on the horizon's heading
  // marks (so on the localizer its tail sits over the ILS course on the
  // heading scale, FCTM NO-120 p.173); it turns with the bank.
  const birdStyle = useAnimatedStyle(() => {
    const v = live.get();
    const pitch = Math.max(-90, Math.min(90, v.pitchDeg));
    return {
      transform: [
        { translateX: Math.max(-HW + 40, Math.min(HW - 40, v.driftDeg * HDG_PX_PER_DEG)) * k },
        { translateY: (pitch - v.fpaDeg) * PITCH_PX_PER_DEG * k },
      ],
    };
  });

  // ROLL OUT's yaw bar: under the aircraft symbol, to the side the nose is
  // to be steered.
  const yawStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.max(-1, Math.min(1, live.get().fdYaw)) * FD_MAX * k }],
  }));
  // The flight path director, where the bird is to go: at the flight path
  // angle ordered, across with the bird, turned by the bank still to make.
  const fpdStyle = useAnimatedStyle(() => {
    const v = live.get();
    const pitch = Math.max(-90, Math.min(90, v.pitchDeg));
    const roll = Math.max(-FPD_MAX_ROLL_DEG, Math.min(FPD_MAX_ROLL_DEG, v.fpdBankDeg - v.bankDeg));
    return {
      transform: [
        { translateX: Math.max(-HW + 40, Math.min(HW - 40, v.driftDeg * HDG_PX_PER_DEG)) * k },
        { translateY: (pitch - v.fpdFpaDeg) * PITCH_PX_PER_DEG * k },
        { rotate: `${roll}deg` },
      ],
    };
  });

  // Bank scale: open boxes at 10, 20 and 30 degrees, lines at 45, green
  // double marks at 67 (bank angle protection), amber X's there in
  // alternate law (FCOM DSC-27-20: the protections lost).
  const bankScale: React.ReactNode[] = [];
  for (const side of [-1, 1]) {
    for (const a of [10, 20, 30]) {
      const [x, y] = polar(R + 12, side * a);
      bankScale.push(
        <View
          key={`b${side * a}`}
          pointerEvents="none"
          style={{
            position: "absolute",
            left: (x - 5) * k,
            top: (y - 10) * k,
            width: 10 * k,
            height: 20 * k,
            borderWidth: 3 * k,
            borderColor: COLORS.white,
            transform: [{ rotate: `${side * a}deg` }],
          }}
        />
      );
    }
    const [x1, y1] = polar(R + 3, side * 45);
    const [x2, y2] = polar(R + 30, side * 45);
    bankScale.push(<Seg key={`b${side * 45}`} k={k} x1={x1} y1={y1} x2={x2} y2={y2} w={4} color={COLORS.white} />);
    if (altLaw) {
      // An X across where the marks are: two diagonals of a 16-unit square.
      const [cx, cy] = polar(R + 11, side * 67);
      for (const d of [-1, 1]) {
        bankScale.push(
          <Seg key={`x${side}${d}`} k={k} x1={cx - 8} y1={cy - 8 * d} x2={cx + 8} y2={cy + 8 * d} w={3} color={COLORS.amber} />
        );
      }
    } else {
      for (const off of [-5, 5]) {
        const a = side * 67 + (off / (R + 10)) * (180 / Math.PI);
        const [gx1, gy1] = polar(R + 2, a);
        const [gx2, gy2] = polar(R + 20, a);
        bankScale.push(<Seg key={`g${side}${off}`} k={k} x1={gx1} y1={gy1} x2={gx2} y2={gy2} w={3} color={COLORS.green} />);
      }
    }
  }

  // Roll index (moves with the horizon) and sideslip index, drawn in a
  // square centred on the sphere and rotated with the bank.
  const RI = R + 40;
  const ox = CX - RI;
  const oy = CY - RI;
  const rollIndex: [number, number][] = [
    [CX, CY - R + 2],
    [CX + 19, CY - R + 30],
    [CX - 19, CY - R + 30],
  ];
  const slip: [number, number][] = [
    [CX - 21, CY - R + 36],
    [CX + 21, CY - R + 36],
    [CX + 31, CY - R + 52],
    [CX - 31, CY - R + 52],
  ];
  const local = (pts: [number, number][]) => pts.map(([x, y]) => [x - ox, y - oy] as [number, number]);

  // Aircraft symbol: two L-shaped wings and a centre square, black with a
  // yellow outline.
  const leftWing: [number, number][] = [
    [217, 491],
    [318, 491],
    [318, 537],
    [300, 537],
    [300, 509],
    [217, 509],
  ];
  const rightWing = leftWing.map(([x, y]) => [2 * CX - x, y] as [number, number]);

  // The bird drawn at the aircraft symbol, in the roll square's frame.
  const birdX = CX - ox;
  const birdY = CY - oy;

  return (
    <>
      {/* Sphere: straight sides (outer clip) and round top and bottom (inner clip). */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: (CX - HW) * k,
          top: (CY - R) * k,
          width: 2 * HW * k,
          height: D * k,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            position: "absolute",
            left: (HW - R) * k,
            top: 0,
            width: D * k,
            height: D * k,
            borderRadius: R * k,
            overflow: "hidden",
            backgroundColor: COLORS.ground,
          }}
        >
          <Animated.View
            style={[MOVING, 
              {
                position: "absolute",
                left: (R - G / 2) * k,
                top: (R - G / 2) * k,
                width: G * k,
                height: G * k,
              },
              horizonStyle,
            ]}
          >
            <View style={{ position: "absolute", left: 0, top: 0, width: G * k, height: (G / 2) * k, backgroundColor: COLORS.sky }} />
            <Seg k={k} x1={0} y1={G / 2} x2={G} y2={G / 2} w={4} color={COLORS.white} />
            <Animated.View style={[MOVING, { position: "absolute", left: 0, top: 0, width: G * k, height: G * k }, marksStyle]}>
              <HorizonHeadingMarks k={k} headingDeg={headingWin} selTrackDeg={selTrackDeg} />
            </Animated.View>
          </Animated.View>

          {/* Pitch scale, visible only between the chords. */}
          <View
            style={{
              position: "absolute",
              left: 0,
              top: (R - CHORD_DY) * k,
              width: D * k,
              height: 2 * CHORD_DY * k,
              overflow: "hidden",
            }}
          >
            <Animated.View
              style={[MOVING, 
                {
                  position: "absolute",
                  left: (R - G / 2) * k,
                  top: (CHORD_DY - G / 2) * k,
                  width: G * k,
                  height: G * k,
                },
                horizonStyle,
              ]}
            >
              <PitchLadder k={k} pitchDeg={pitchWin} tailStrikeDeg={tailStrikeDeg} />
            </Animated.View>
          </View>
          {/* The chords themselves are not drawn: on the aircraft the pitch
              scale just ends there. */}
          {risingGround && (
            <Animated.View
              pointerEvents="none"
              style={[MOVING, { position: "absolute", left: 0, top: R * k, width: D * k, height: D * k }, groundStyle]}
            >
              <View style={{ position: "absolute", left: 0, top: 0, width: D * k, height: D * k, backgroundColor: COLORS.ground }} />
              <Seg k={k} x1={0} y1={0} x2={D} y2={0} w={4} color={COLORS.white} />
            </Animated.View>
          )}
        </View>
      </View>

      {bankScale}
      {/* Fixed zero-bank index above the scale. */}
      <Poly
        k={k}
        pts={[
          [CX - 18, CY - R - 28],
          [CX + 18, CY - R - 28],
          [CX, CY - R - 5],
        ]}
        color={COLORS.yellow}
      />

      <Animated.View
        pointerEvents="none"
        style={[MOVING, 
          {
            position: "absolute",
            left: ox * k,
            top: oy * k,
            width: 2 * RI * k,
            height: 2 * RI * k,
          },
          bankStyle,
        ]}
      >
        <Poly k={k} pts={local(rollIndex)} color={COLORS.yellow} />
        <Animated.View pointerEvents="none" style={[MOVING, styles.layer, { width: 2 * RI * k, height: 2 * RI * k }, slipStyle]}>
          <Poly k={k} pts={local(slip)} color={betaTarget ? COLORS.cyan : COLORS.yellow} />
        </Animated.View>
      </Animated.View>

      {/* Flight director bars, in the aircraft's frame: the pitch bar above
          the symbol asks for more pitch, the roll bar to the right for more
          right bank. */}
      {fd && (
        <>
          <Animated.View pointerEvents="none" style={[MOVING, styles.layer, { width: 1000 * k, height: 1000 * k }, fdPitchStyle]}>
            <Seg k={k} x1={CX - FD_HALF} y1={CY} x2={CX + FD_HALF} y2={CY} w={6} color={COLORS.green} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[MOVING, styles.layer, { width: 1000 * k, height: 1000 * k }, fdBankStyle]}>
            <Seg k={k} x1={CX} y1={CY - FD_HALF} x2={CX} y2={CY + FD_HALF} w={6} color={COLORS.green} />
          </Animated.View>
        </>
      )}

      {yawBar && (
        <Animated.View pointerEvents="none" style={[MOVING, styles.layer, { width: 1000 * k, height: 1000 * k }, yawStyle]}>
          <Seg k={k} x1={CX} y1={CY + 40} x2={CX} y2={CY + 110} w={10} color={COLORS.green} />
        </Animated.View>
      )}

      <Box k={k} x={217} y={491} w={101} h={18} fill={COLORS.black} />
      <Box k={k} x={300} y={491} w={18} h={46} fill={COLORS.black} />
      <Box k={k} x={2 * CX - 318} y={491} w={101} h={18} fill={COLORS.black} />
      <Box k={k} x={2 * CX - 318} y={491} w={18} h={46} fill={COLORS.black} />
      <Poly k={k} pts={leftWing} color={COLORS.yellow} />
      <Poly k={k} pts={rightWing} color={COLORS.yellow} />
      <Box k={k} x={CX - 9} y={CY - 9} w={18} h={18} fill={COLORS.black} stroke={COLORS.yellow} sw={4} />

      {bird && (
        <Animated.View
          pointerEvents="none"
          style={[MOVING, 
            {
              position: "absolute",
              left: ox * k,
              top: oy * k,
              width: 2 * RI * k,
              height: 2 * RI * k,
            },
            bankStyle,
          ]}
        >
          <Animated.View pointerEvents="none" style={[MOVING, styles.layer, { width: 2 * RI * k, height: 2 * RI * k }, birdStyle]}>
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: (birdX - 12) * k,
                top: (birdY - 12) * k,
                width: 24 * k,
                height: 24 * k,
                borderRadius: 12 * k,
                borderWidth: 4 * k,
                borderColor: COLORS.green,
              }}
            />
            <Seg k={k} x1={birdX - 36} y1={birdY} x2={birdX - 12} y2={birdY} w={4} color={COLORS.green} />
            <Seg k={k} x1={birdX + 12} y1={birdY} x2={birdX + 36} y2={birdY} w={4} color={COLORS.green} />
            <Seg k={k} x1={birdX} y1={birdY - 12} x2={birdX} y2={birdY - 27} w={4} color={COLORS.green} />
          </Animated.View>
        </Animated.View>
      )}
      {bird && fpd && (
        <Animated.View
          pointerEvents="none"
          style={[MOVING, { position: "absolute", left: ox * k, top: oy * k, width: 2 * RI * k, height: 2 * RI * k }, bankStyle]}
        >
          <Animated.View pointerEvents="none" style={[MOVING, styles.layer, { width: 2 * RI * k, height: 2 * RI * k }, fpdStyle]}>
            <Seg k={k} x1={birdX - FPD_HALF} y1={birdY} x2={birdX - FPD_GAP} y2={birdY} w={5} color={COLORS.green} />
            <Seg k={k} x1={birdX + FPD_GAP} y1={birdY} x2={birdX + FPD_HALF} y2={birdY} w={5} color={COLORS.green} />
            <Seg k={k} x1={birdX - FPD_GAP} y1={birdY} x2={birdX - FPD_GAP} y2={birdY + 14} w={5} color={COLORS.green} />
            <Seg k={k} x1={birdX + FPD_GAP} y1={birdY} x2={birdX + FPD_GAP} y2={birdY + 14} w={5} color={COLORS.green} />
          </Animated.View>
        </Animated.View>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, top: 0 },
});
