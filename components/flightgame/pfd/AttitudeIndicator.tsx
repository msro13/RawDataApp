// Airbus attitude sphere: sky and ground inside a circle cut by straight
// sides, a pitch scale shown only between two chords, a fixed bank scale
// with a roll index that turns with the horizon, heading marks and the
// selected heading or track (blue) on the horizon line, the fixed aircraft
// symbol, the flight director bars, and the flight path vector ("bird").
import React from "react";
import { View } from "react-native";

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

type Props = {
  k: number;
  pitchDeg: number;
  bankDeg: number;
  headingDeg: number;
  fpaDeg?: number; // over the ground
  driftDeg?: number; // the track's angle from the heading, positive right
  fdPitchDeg?: number; // flight director targets: its bars show
  fdBankDeg?: number;
  selTrackDeg?: number; // FCU selected heading or track
};

const R = SPHERE_R;
const HW = SPHERE_HALF_W;
const D = 2 * R;
// Size of the rotating sky/ground and pitch-scale groups: large enough to
// cover the sphere at any bank with the horizon pushed far off by pitch.
const G = 2800;
const LADDER_SPAN_DEG = 24; // pitch-scale lines drawn either side of the pitch

const deg2rad = (d: number) => (d * Math.PI) / 180;
const delta = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

// Flight director bars: half length, and how far they move (design units).
// The pitch bar moves with the pitch order on the pitch scale's scale, the
// roll bar this many units per degree of bank order (estimate).
const FD_HALF = 110;
const FD_MAX = 130;
const FD_ROLL_PX_PER_DEG = 3.5;
// The selected heading or track on the horizon: a blue line up from it.
const SEL_TRACK_H = 60;

// Point at radius r from the sphere centre, `a` degrees right of vertical.
function polar(r: number, a: number): [number, number] {
  return [CX + r * Math.sin(deg2rad(a)), CY - r * Math.cos(deg2rad(a))];
}

function PitchLadder({ k, pitchDeg }: { k: number; pitchDeg: number }) {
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
  return <>{lines}</>;
}

function HorizonHeadingMarks({ k, headingDeg, selTrackDeg }: { k: number; headingDeg: number; selTrackDeg?: number }) {
  const c = G / 2;
  const marks: React.ReactNode[] = [];
  const first = Math.ceil((headingDeg - 40) / 10) * 10;
  for (let h = first; h <= headingDeg + 40; h += 10) {
    const x = c + (h - headingDeg) * HDG_PX_PER_DEG;
    marks.push(<Seg key={h} k={k} x1={x} y1={c} x2={x} y2={c + 14} w={3} color={COLORS.white} />);
  }
  // The selected heading or track, on the heading marks: with the bird's
  // tail on it the aircraft flies that track.
  if (selTrackDeg !== undefined) {
    const off = delta(selTrackDeg, headingDeg);
    if (Math.abs(off) * HDG_PX_PER_DEG < HW) {
      const x = c + off * HDG_PX_PER_DEG;
      marks.push(<Seg key="sel" k={k} x1={x} y1={c - SEL_TRACK_H} x2={x} y2={c} w={5} color={COLORS.cyan} />);
    }
  }
  return <>{marks}</>;
}

export default function AttitudeIndicator({
  k,
  pitchDeg,
  bankDeg,
  headingDeg,
  fpaDeg,
  driftDeg,
  fdPitchDeg,
  fdBankDeg,
  selTrackDeg,
}: Props) {
  const pitch = Math.max(-90, Math.min(90, pitchDeg));
  const shift = pitch * PITCH_PX_PER_DEG;
  const horizonTransform = [{ rotate: `${-bankDeg}deg` }, { translateY: shift * k }];

  // Bank scale: open boxes at 10, 20 and 30 degrees, lines at 45, green
  // double marks at 67 (bank angle protection).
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
    for (const off of [-5, 5]) {
      const a = side * 67 + (off / (R + 10)) * (180 / Math.PI);
      const [gx1, gy1] = polar(R + 2, a);
      const [gx2, gy2] = polar(R + 20, a);
      bankScale.push(<Seg key={`g${side}${off}`} k={k} x1={gx1} y1={gy1} x2={gx2} y2={gy2} w={3} color={COLORS.green} />);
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

  // Flight path vector, in the horizon's frame: its flight path angle above
  // or below the horizon, and across, the drift on the horizon's heading
  // marks (so on the localizer its tail sits over the ILS course on the
  // heading scale, FCTM NO-120 p.173); it turns with the bank.
  const showBird = fpaDeg !== undefined && driftDeg !== undefined;
  const birdX = CX + Math.max(-HW + 40, Math.min(HW - 40, (driftDeg ?? 0) * HDG_PX_PER_DEG)) - ox;
  const birdY = CY + (pitch - (fpaDeg ?? 0)) * PITCH_PX_PER_DEG - oy;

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
          <View
            style={{
              position: "absolute",
              left: (R - G / 2) * k,
              top: (R - G / 2) * k,
              width: G * k,
              height: G * k,
              transform: horizonTransform,
            }}
          >
            <View style={{ position: "absolute", left: 0, top: 0, width: G * k, height: (G / 2) * k, backgroundColor: COLORS.sky }} />
            <Seg k={k} x1={0} y1={G / 2} x2={G} y2={G / 2} w={4} color={COLORS.white} />
            <HorizonHeadingMarks k={k} headingDeg={headingDeg} selTrackDeg={selTrackDeg} />
          </View>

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
            <View
              style={{
                position: "absolute",
                left: (R - G / 2) * k,
                top: (CHORD_DY - G / 2) * k,
                width: G * k,
                height: G * k,
                transform: horizonTransform,
              }}
            >
              <PitchLadder k={k} pitchDeg={pitch} />
            </View>
          </View>

          <Seg k={k} x1={0} y1={R - CHORD_DY} x2={D} y2={R - CHORD_DY} w={4} color={COLORS.white} />
          <Seg k={k} x1={0} y1={R + CHORD_DY} x2={D} y2={R + CHORD_DY} w={4} color={COLORS.white} />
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

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: ox * k,
          top: oy * k,
          width: 2 * RI * k,
          height: 2 * RI * k,
          transform: [{ rotate: `${-bankDeg}deg` }],
        }}
      >
        <Poly k={k} pts={local(rollIndex)} color={COLORS.yellow} />
        <Poly k={k} pts={local(slip)} color={COLORS.yellow} />
      </View>

      {/* Flight director bars, in the aircraft's frame: the pitch bar above
          the symbol asks for more pitch, the roll bar to the right for more
          right bank. */}
      {fdPitchDeg !== undefined && (
        <Seg
          k={k}
          x1={CX - FD_HALF}
          y1={CY - Math.max(-FD_MAX, Math.min(FD_MAX, (fdPitchDeg - pitch) * PITCH_PX_PER_DEG))}
          x2={CX + FD_HALF}
          y2={CY - Math.max(-FD_MAX, Math.min(FD_MAX, (fdPitchDeg - pitch) * PITCH_PX_PER_DEG))}
          w={6}
          color={COLORS.green}
        />
      )}
      {fdBankDeg !== undefined && (
        <Seg
          k={k}
          x1={CX + Math.max(-FD_MAX, Math.min(FD_MAX, (fdBankDeg - bankDeg) * FD_ROLL_PX_PER_DEG))}
          y1={CY - FD_HALF}
          x2={CX + Math.max(-FD_MAX, Math.min(FD_MAX, (fdBankDeg - bankDeg) * FD_ROLL_PX_PER_DEG))}
          y2={CY + FD_HALF}
          w={6}
          color={COLORS.green}
        />
      )}

      <Box k={k} x={217} y={491} w={101} h={18} fill={COLORS.black} />
      <Box k={k} x={300} y={491} w={18} h={46} fill={COLORS.black} />
      <Box k={k} x={2 * CX - 318} y={491} w={101} h={18} fill={COLORS.black} />
      <Box k={k} x={2 * CX - 318} y={491} w={18} h={46} fill={COLORS.black} />
      <Poly k={k} pts={leftWing} color={COLORS.yellow} />
      <Poly k={k} pts={rightWing} color={COLORS.yellow} />
      <Box k={k} x={CX - 9} y={CY - 9} w={18} h={18} fill={COLORS.black} stroke={COLORS.yellow} sw={4} />

      {showBird && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: ox * k,
            top: oy * k,
            width: 2 * RI * k,
            height: 2 * RI * k,
            transform: [{ rotate: `${-bankDeg}deg` }],
          }}
        >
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
        </View>
      )}
    </>
  );
}
