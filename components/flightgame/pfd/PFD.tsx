// Airbus-style primary flight display, drawn on a square 1000 × 1000 design
// canvas (see theme.ts) and scaled to fit the space it is given.
import React, { useEffect } from "react";
import { View } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import AltitudeTape from "./AltitudeTape";
import AttitudeIndicator from "./AttitudeIndicator";
import FMA, { type FmaBoxes } from "./FMA";
import HeadingTape, { HDG_Y0 } from "./HeadingTape";
import { liveOf, type PfdLiveValue } from "./live";
import RadioAltitude from "./RadioAltitude";
import LsScales, { LOC_ABOVE_HDG, LOC_Y } from "./LsScales";
import { Box, Txt } from "./prims";
import SpeedTape from "./SpeedTape";
import { COLORS, CX, CY } from "./theme";
import { COCKPIT } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";
import RudTrim from "./RudTrim";
import VSI from "./VSI";
import { A350_900 } from "@/sim/aircraft/profiles/a350-900";
import type { Fma } from "@/sim/autoflight/fma";

export type PFDData = {
  iasKt: number;
  altFt: number;
  vsFpm: number;
  headingDeg: number;
  pitchDeg: number;
  bankDeg: number;
  thrustPct: number;
  n1Pct: number;
  thrustLever: number; // 0..1
  stalled: boolean;
  onGround: boolean;
  crashed: boolean;
  thrustLock: "NONE" | "A.FLOOR" | "TOGA LK";
  speedBrakes: boolean;
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  // Alternate law: the stall warning's speed (VSW), its barber pole in
  // place of α-prot's and α-max's strips.
  vswKt?: number;
  vmaxKt?: number;
  greenDotKt?: number;
  sKt?: number;
  fKt?: number;
  vfeNextKt?: number;
  speedTrendKt?: number;
  crashReason?: string;
  locNorm?: number;
  gsNorm?: number;
  locValid?: boolean;
  gsValid?: boolean;
  fpaDeg?: number;
  ilsDmeNm?: number;
  ilsIdent?: string;
  ilsFreqMhz?: number;
  ilsCourseDeg?: number;
  trackDeg?: number; // over the ground
  driftDeg?: number; // the track's angle from the heading, positive right
  // Autoflight (the flight game): the FMA, the flight director's pitch and
  // bank targets (its bars), the FCU's selected heading or track, and
  // whether the FPV shows (TRK-FPA; HDG-V/S gives the FD bars instead).
  fma?: Fma;
  fmaBoxes?: FmaBoxes;
  flashOn?: boolean;
  fdPitchDeg?: number;
  fdBankDeg?: number;
  // The flight path director (TRK-FPA with an FD on): its flight path
  // angle and bank orders.
  fpdFpaDeg?: number;
  fpdBankDeg?: number;
  // ROLL OUT's yaw bar (PRO-NOR-SRP-01-70 p.679): its steering order.
  fdYaw?: number;
  selTrackDeg?: number;
  birdOn?: boolean; // default on
  // The speed target: magenta when managed, cyan when selected.
  speedTargetKt?: number;
  speedTargetManaged?: boolean;
  // Radio altimeter (profiles that model it): the radio height (null: no
  // reading), the DH, whether the DH flag shows now (it flashes), and the
  // tail strike pitch limit when it shows.
  raFt?: number | null;
  dhFt?: number;
  dhShow?: boolean;
  // A CAT I's DA (the MCDU's BARO minimum): the altitude's digits turn
  // amber below it.
  mdaFt?: number;
  // The FCU's selected altitude, cyan on the altitude scale.
  selAltFt?: number;
  // Engine out with the flaps extended: the sideslip index is the blue
  // β target (components/efato).
  betaTarget?: boolean;
  // The A350's rudder trim, −1..1, right +: shown once an engine has failed
  // (components/efato).
  rudTrim?: number;
  // The take-off's V1 and VR, cyan on the speed scale.
  v1Kt?: number;
  vrKt?: number;
  tailStrikeDeg?: number;
  // The windshear warnings (sim/failures/windshear.ts): the FAC's red
  // WINDSHEAR, and the predictive system's W/S AHEAD, red or amber.
  windshear?: boolean;
  wsAhead?: "RED" | "AMBER" | null;
  // The EGPWS's terrain look-ahead (sim/failures/terrain.ts): PULL UP in
  // red on its warning, TERRAIN AHEAD in amber on its caution (the game's
  // estimate of where; the A320's glareshield has its own PULL UP light).
  terrain?: "CAUTION" | "WARNING" | null;
  // A TCAS RA's sectors on the vertical speed scale (sim/world/traffic.ts).
  raSectors?: { red: [number, number]; green: [number, number] } | null;
};

type Props = {
  width: number;
  height: number;
  data: PFDData;
  // The moving parts, set every frame (see live.ts); without it they move
  // with `data`.
  live?: PfdLiveValue;
  // The EFIS LS pushbutton: the localizer and glideslope scales show (on
  // unless it says otherwise).
  ls?: boolean;
  leverMct?: number;
  // Lay out as for this taller box and show its top `height`: the scales
  // keep their length and the heading scale and DME distance move up into
  // view (the phone, where the ECAM strip takes the bottom of the PFD's
  // space).
  layoutHeight?: number;
  // The FMA as a compact strip above the bank scale (see FMA.tsx): the
  // game's windshield comes down over the display's top (PFD_SILL).
  compactFma?: boolean;
  // Alternate law (the STALL RECOVERY and UNRELIABLE SPEED drills): amber
  // X's for the bank protection's green marks.
  altLaw?: boolean;
  // Clear where no scale is (PFD_FACE): left of the speed scale, right of
  // the vertical speed scale and above the glareshield's edge, so the
  // windshield behind the display shows there (a phone's portrait; 13 Dec
  // 2026, the user, from a screenshot).
  clearSides?: boolean;
  // With clearSides, the face in a rounded black bezel (PFD_BEZEL; 14 Dec
  // 2026, the user, from a picture of a refined cockpit), the display
  // shown down to the bezel's foot at the box's.
  bezel?: boolean;
};

// The glareshield's edge over the display, in its design units: where the
// game's windshield, lying over the top of the display, stops
// (outside/sill.ts; decided 20 Nov 2026, the user: "A320 glareshield"). It
// runs level `crown` down, just above the compact FMA's top (its dividers
// from 114, its boxed modes from about 117), for `flat` either side of the
// display's middle, past the FMA's 150 to 850, then eases down at the sides
// clear of the speed and altitude scales' tops and the vertical speed
// scale's. In landscape it comes down no lower than `bottom`, where the
// controls either side begin.
export const PFD_SILL = { crown: 106, flat: 360, bottom: 272 };

// The display's black face with clearSides, in its design units: from the
// speed scale's end lines (12) to just past the vertical speed scale's
// right edge (970), below the glareshield's edge.
export const PFD_FACE = { left: 12, right: 988, top: PFD_SILL.crown };
// The bezel round the face, in points: its width and its outer radius.
export const PFD_BEZEL = { width: 6, radius: 18 };

// How the display sits in a box: its scale (pixels a design unit) and the
// canvas's left edge.
export function pfdFrame(width: number, height: number, layoutHeight?: number): { k: number; left: number } {
  const side = Math.max(0, Math.min(width, Math.max(height, layoutHeight ?? height)));
  return { k: side / 1000, left: (width - side) / 2 };
}

// A game banner (not on the real PFD): text in a box, centred on x.
function Banner({
  k,
  y,
  text,
  color,
  size = 34,
  sub,
}: {
  k: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  sub?: string;
}) {
  const w = (text.length * 0.635 + 1.2) * size;
  const h = size * (sub ? 2.3 : 1.5);
  return (
    <>
      <Box k={k} x={CX - w / 2} y={y - size * 0.75} w={w} h={h} fill="rgba(0,0,0,0.7)" stroke={color} sw={4} />
      <Txt k={k} x={CX} y={y} size={size} color={color} align="center" bold>
        {text}
      </Txt>
      {sub && (
        <Txt k={k} x={CX} y={y + size * 0.95} size={size * 0.5} color={COLORS.white} align="center">
          {sub}
        </Txt>
      )}
    </>
  );
}

// The predictive W/S AHEAD: in the middle of the attitude sphere, just
// above the aircraft symbol, large and with no box, red for the warning and
// amber for the caution (decided 19 Nov 2026, the user, from an A320 PFD's
// photo; it was in the lower left with the reactive WINDSHEAR).
const WS_AHEAD_Y = CY - 50;
const WS_AHEAD_SIZE = 40;

// A PFD message in the attitude sphere's lower left, as the reactive
// windshear warning shows: bold, on a dark ground so it reads over the sky.
const MSG_X = CX - 148; // left of the radio height under the sphere
const MSG_Y = 545; // above the radio height
const MSG_SIZE = 24;
function PfdMessage({ k, text, color }: { k: number; text: string; color: string }) {
  const w = (text.length * 0.635 + 0.8) * MSG_SIZE;
  return (
    <>
      <Box k={k} x={MSG_X - w / 2} y={MSG_Y - MSG_SIZE * 0.72} w={w} h={MSG_SIZE * 1.4} fill="rgba(0,0,0,0.6)" />
      <Txt k={k} x={MSG_X} y={MSG_Y} size={MSG_SIZE} color={color} align="center" bold>
        {text}
      </Txt>
    </>
  );
}

// Moves a part of the PFD down by dy design units, so parts drawn for the
// square canvas can sit lower on a taller one.
function Shift({ k, dy, children }: { k: number; dy: number; children: React.ReactNode }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", left: 0, top: dy * k, width: 1000 * k, height: 1000 * k }}
    >
      {children}
    </View>
  );
}

export default function PFD({
  width,
  height,
  data,
  live,
  ls = true,
  leverMct = A350_900.leverMct,
  layoutHeight,
  compactFma,
  altLaw = false,
  clearSides = false,
  bezel = false,
}: Props) {
  const own = useSharedValue(liveOf(data));
  useEffect(() => {
    if (!live) own.set(liveOf(data));
  }, [live, own, data]);
  const lv = live ?? own;
  // The canvas is 1000 units wide. When the box is taller than wide (phone
  // portrait), the PFD fills it: the canvas grows downwards, the sphere and
  // its scales move down by dy, the speed, altitude and vertical speed
  // scales get longer, and the heading scale stays at the bottom.
  const layoutH = Math.max(height, layoutHeight ?? height);
  const side = Math.max(0, Math.min(width, layoutH));
  const k = side / 1000;
  const canvasH = layoutH > width ? layoutH / Math.max(k, 1e-6) : 1000;
  const dy = (canvasH - 1000) / 2;
  const cy = CY + dy;
  // Cut off: the heading scale moves up by all but the empty margin under
  // it (40 design units), and the DME distance drops below the speed scale,
  // level with QNH.
  // In a bezel the display shows down to the bezel's foot: the heading
  // scale and the DME distance move up over it.
  const shownH = clearSides && bezel ? Math.max(0, height - PFD_BEZEL.width - 1) : height;
  const lift = Math.max(0, (layoutH - shownH) / Math.max(k, 1e-6) - 40);
  // The speed scale shorter by as much, so the ILS's frequency and DME
  // distance under it stay clear of it.
  const bezelLift = (height - shownH) / Math.max(k, 1e-6);
  const dmeDrop = lift > 0 ? 30 : 0;
  // The localizer scale stays clear above the heading scale (LsScales), in
  // the sphere's frame (moved down by dy).
  const hdgShift = 2 * dy - lift;
  const locY = Math.min(LOC_Y + dy, HDG_Y0 + hdgShift - LOC_ABOVE_HDG) - dy;

  return (
    <View style={{ width, height, backgroundColor: clearSides ? undefined : COLORS.black, alignItems: "center", justifyContent: shownH < height ? "flex-start" : "center" }}>
      <View style={{ width: side, height: Math.min(canvasH * k, shownH), overflow: "hidden", backgroundColor: clearSides ? undefined : COLORS.black }}>
        {clearSides && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: PFD_FACE.left * k,
              width: (PFD_FACE.right - PFD_FACE.left) * k,
              top: PFD_FACE.top * k,
              bottom: 0,
              backgroundColor: COLORS.black,
            }}
          />
        )}
        <Shift k={k} dy={dy}>
          <AttitudeIndicator
            k={k}
            live={lv}
            pitchDeg={data.pitchDeg}
            headingDeg={data.headingDeg}
            bird={data.birdOn !== false && data.fpaDeg !== undefined && data.driftDeg !== undefined}
            fd={data.fdPitchDeg !== undefined}
            fpd={data.fpdFpaDeg !== undefined}
            yawBar={data.fdYaw !== undefined}
            selTrackDeg={data.selTrackDeg}
            risingGround={data.raFt !== undefined}
            tailStrikeDeg={data.tailStrikeDeg}
            altLaw={altLaw}
            betaTarget={data.betaTarget}
          />
          {data.raFt !== undefined && !data.crashed && (
            <RadioAltitude k={k} raFt={data.raFt} dhFt={data.dhFt} dhShow={data.dhShow ?? false} locY={locY} />
          )}
          {ls && (
            <LsScales
              k={k}
              locNorm={data.locNorm}
              gsNorm={data.gsNorm}
              locValid={data.locValid}
              gsValid={data.gsValid}
              ilsDmeNm={data.ilsDmeNm}
              ident={data.ilsIdent}
              freqMhz={data.ilsFreqMhz}
              dmeShift={dy - lift + dmeDrop}
              locY={locY}
            />
          )}
        </Shift>
        <SpeedTape
          k={k}
          live={lv}
          iasKt={data.iasKt}
          vlsKt={data.vlsKt}
          vAlphaProtKt={data.vAlphaProtKt}
          vAlphaMaxKt={data.vAlphaMaxKt}
          vswKt={data.vswKt}
          vmaxKt={data.vmaxKt}
          greenDotKt={data.greenDotKt}
          sKt={data.sKt}
          fKt={data.fKt}
          vfeNextKt={data.vfeNextKt}
          speedTrendKt={data.speedTrendKt}
          targetKt={data.speedTargetKt}
          targetManaged={data.speedTargetManaged}
          v1Kt={data.v1Kt}
          vrKt={data.vrKt}
          cy={cy}
          y0={253}
          y1={765 + 2 * dy - bezelLift}
        />
        <AltitudeTape
          k={k}
          live={lv}
          altFt={data.altFt}
          cy={cy}
          y0={238}
          y1={732 + 2 * dy}
          groundRef={data.raFt !== undefined}
          selAltFt={data.selAltFt}
          mdaFt={data.mdaFt}
        />
        <VSI k={k} live={lv} vsFpm={data.vsFpm} altFt={data.altFt} raSectors={data.raSectors} cy={cy} y0={185} y1={815 + 2 * dy} />
        <Shift k={k} dy={hdgShift}>
          <HeadingTape
            k={k}
            live={lv}
            headingDeg={data.headingDeg}
            ilsCourseDeg={data.ilsCourseDeg}
            selTrackDeg={data.selTrackDeg}
            selBeside={locY < LOC_Y}
          />
          {data.rudTrim !== undefined && <RudTrim k={k} trim={data.rudTrim} />}
        </Shift>
        <FMA
          k={k}
          thrustLock={data.thrustLock}
          thrustLever={data.thrustLever}
          leverMct={leverMct}
          fma={data.fma}
          boxed={data.fmaBoxes}
          flashOn={data.flashOn}
          compact={compactFma}
        />

        <Shift k={k} dy={dy}>
          {data.stalled && <Banner k={k} y={345} text="STALL" color={COLORS.red} size={40} />}
          {/* The windshear messages (DSC-31-40: the FAC's WINDSHEAR before
              the radar's W/S AHEAD): the reactive one in the sphere's lower
              left, the predictive one in its middle. */}
          {data.windshear ? (
            <PfdMessage k={k} text="WINDSHEAR" color={COLORS.red} />
          ) : data.terrain ? (
            <PfdMessage
              k={k}
              text={data.terrain === "WARNING" ? "PULL UP" : "TERRAIN AHEAD"}
              color={data.terrain === "WARNING" ? COLORS.red : COLORS.amber}
            />
          ) : (
            data.wsAhead && (
              <Txt
                k={k}
                x={CX}
                y={WS_AHEAD_Y}
                size={WS_AHEAD_SIZE}
                color={data.wsAhead === "RED" ? COLORS.red : COLORS.amber}
                align="center"
                bold
                halo
              >
                W/S AHEAD
              </Txt>
            )
          )}
          {/* Above the radio height's readout where it shows. */}
          {data.onGround && !data.crashed && (
            <Banner k={k} y={data.raFt !== undefined ? 590 : 655} text="GROUND" color={COLORS.amber} size={30} />
          )}
          {data.crashed && (
            <Banner
              k={k}
              y={470}
              text="CRASH"
              color={COLORS.red}
              size={46}
              sub={data.crashReason ? `${data.crashReason} · press ⟲` : "press ⟲ to restart"}
            />
          )}
        </Shift>
      </View>
      {clearSides && bezel && (
        <PfdBezel
          left={(width - side) / 2 + PFD_FACE.left * k}
          right={(width - side) / 2 + PFD_FACE.right * k}
          top={PFD_FACE.top * k}
          bottom={Math.min(canvasH * k, shownH)}
        />
      )}
    </View>
  );
}

// The bezel: a black ring round the face (left, right, top, bottom: its
// edges), a lit rim outside it. Over the display, so it rounds the
// face's corners off. Since 21 Dec 2026 (the user, from a picture of a
// three-dimensional cockpit) it stands off the panel: its rim lit along the
// top and dark along the foot, a shadow round it on the panel, the ring
// bevelled, the glass sunk in it under a faint sheen.
function PfdBezel({ left, right, top, bottom }: { left: number; right: number; top: number; bottom: number }) {
  const { width: b, radius: r } = PFD_BEZEL;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: left - b - 1,
        width: right - left + 2 * b + 2,
        top: top - b - 1,
        height: bottom - top + 2 * b + 2,
        borderRadius: r + 1,
        borderWidth: 1,
        borderColor: COCKPIT.bezelEdge,
        borderBottomColor: COCKPIT.bezel,
        boxShadow: `0px 3px 4px ${COCKPIT.shadow}, 0px 10px 18px rgba(0, 0, 0, 0.45)`,
      }}
    >
      <View
        style={{
          flex: 1,
          borderRadius: r,
          borderWidth: b,
          borderColor: COCKPIT.bezel,
          borderTopColor: COCKPIT.bezelFrame,
          overflow: "hidden",
        }}
      >
        <View
          style={[
            {
              flex: 1,
              borderRadius: Math.max(0, r - b),
              boxShadow: "inset 0px 3px 6px rgba(0, 0, 0, 0.85), inset 0px -1px 0px rgba(255, 255, 255, 0.06)",
            },
            GLASS_SHEEN,
          ]}
        />
      </View>
    </View>
  );
}

// A faint reflection across the PFD's glass, from the top left.
const GLASS_SHEEN = gradient(
  "linear-gradient(155deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.025) 28%, rgba(255, 255, 255, 0) 45%)"
);
