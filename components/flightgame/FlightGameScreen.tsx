import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  LayoutChangeEvent,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import Constants from "expo-constants";
import { useLocalSearchParams, useRouter } from "expo-router";

import FlapsLever from "@/components/flightgame/controls/FlapsLever";
import GameButtons from "@/components/flightgame/GameButtons";
import GearLever, {
  GearLights,
  gearLightsHeight,
  gearPlacardHeight,
} from "@/components/flightgame/controls/GearLever";
import { POSTER_PLATE } from "@/components/flightgame/controls/PosterPart";
import Sidestick, {
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import SpeedbrakeLever, { speedbrakeLeverHeight } from "@/components/flightgame/controls/SpeedbrakeLever";
import ThrustLever, { thrustLeverHeight } from "@/components/flightgame/controls/ThrustLever";
import { EcamStrip, panelData, type PanelData } from "@/components/flightgame/Ecam";
import PFD, { type PFDData } from "@/components/flightgame/pfd/PFD";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { pfdData } from "@/components/flightgame/pfd/pfdData";
import { useGameSound } from "@/components/flightgame/sound/useGameSound";
import { step } from "@/sim/aircraft/integrator";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { flightGameStart, type GameStart } from "@/sim/headless/scenarios";

// The free-flight game flies the A320 of the training session: slats and
// flaps, gear, speedbrakes, reversers and autobrake.
const AIRCRAFT = A320CEO_CFM56;

const HUD_EVERY_N_FRAMES = 6; // ~10 Hz UI refresh on a 60 Hz physics loop
const SOUND_EVERY_N_FRAMES = 3; // 20 Hz sound updates
const CODE_VERSION =
  (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";

type Hud = { pfd: PFDData; panel: PanelData };
const hudOf = (s: AircraftState): Hud => ({
  pfd: pfdData(AIRCRAFT, s),
  panel: panelData(AIRCRAFT, s),
});

// Portrait: the PFD's share of the screen height.
const PFD_SHARE = 0.59;
// iPad: the PFD's share of the height in portrait (at most a square) and
// of the width in landscape, from the smaller window side upwards.
const TABLET_MIN = 600;
const TABLET_PFD_SHARE = 0.52;
const TABLET_PFD_SHARE_W = 0.48;
const PAD = 4;
const LIGHTS_GAP = 3; // between the L/G placard and the LDG GEAR lights
const BEZEL = 5; // margin round the ECAM strip

// The pedestal's top edge, in the shadow of the instrument panel.
const SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.32) 0%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// The start from the route's parameters (dist, angle, side), if any.
function parseStart(p: { dist?: string; angle?: string; side?: string }): GameStart | undefined {
  if (p.dist === undefined) return undefined;
  const num = (v: string | undefined, lo: number, hi: number, fallback: number) => {
    const x = Number(v);
    return Number.isFinite(x) ? clamp(x, lo, hi) : fallback;
  };
  return {
    distNm: num(p.dist, 2, 20, 10),
    angleDeg: num(p.angle, 0, 90, 0),
    side: p.side === "L" ? "L" : "R",
  };
}

export default function FlightGameScreen() {
  const router = useRouter();
  const [layout, setLayout] = useState({ w: 0, h: 0 });

  const stickRef = useRef<SidestickValue>({ x: 0, y: 0 });
  // The start chosen on the setup screen; without one, level at 3,000 ft on
  // the localizer, clean (headless twin: a320-game-approach). Ground
  // spoilers armed and autobrake LO either way.
  const { dist, angle, side } = useLocalSearchParams<{ dist?: string; angle?: string; side?: string }>();
  const start = useMemo(() => parseStart({ dist, angle, side }), [dist, angle, side]);
  const [first] = useState(() => flightGameStart(start));
  const stateRef = useRef<AircraftState>(first);
  const thrustRef = useRef<number>(first.thrustCmd);
  const flapsRef = useRef(first.flapsLever);
  const speedbrakeRef = useRef(0);
  const gearRef = useRef(first.gearDown);
  const [gearDown, setGearDown] = useState(first.gearDown);
  // Remounts the levers on reset so their graphics match the new state.
  const [controlsKey, setControlsKey] = useState(0);
  const frameCountRef = useRef(0);
  const soundCountRef = useRef(0);
  const [muted, setMuted] = useState(false);
  const { update: updateSound, reset: resetSound } = useGameSound(AIRCRAFT, muted);

  const [hud, setHud] = useState<Hud>(() => hudOf(stateRef.current));

  const onStickChange = useCallback((v: SidestickValue) => {
    stickRef.current = v;
  }, []);
  const onThrustChange = useCallback((t: number) => {
    thrustRef.current = t;
  }, []);
  const onFlapsChange = useCallback((n: number) => {
    flapsRef.current = n;
  }, []);
  const onSpeedbrakeChange = useCallback((v: number) => {
    speedbrakeRef.current = v;
  }, []);
  const onGearChange = useCallback((down: boolean) => {
    gearRef.current = down;
    setGearDown(down);
  }, []);

  useGameLoop(
    useCallback((dt: number) => {
      stateRef.current = step(
        AIRCRAFT,
        stateRef.current,
        {
          stickX: stickRef.current.x,
          stickY: stickRef.current.y,
          thrust: thrustRef.current,
          flapsLever: flapsRef.current,
          gearDown: gearRef.current,
          speedbrakeLever: speedbrakeRef.current,
        },
        dt
      );
      frameCountRef.current = (frameCountRef.current + 1) % HUD_EVERY_N_FRAMES;
      if (frameCountRef.current === 0) {
        setHud(hudOf(stateRef.current));
      }
      soundCountRef.current = (soundCountRef.current + 1) % SOUND_EVERY_N_FRAMES;
      if (soundCountRef.current === 0) {
        updateSound(stateRef.current, SOUND_EVERY_N_FRAMES * dt);
      }
    }, [updateSound])
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const onReset = useCallback(() => {
    const s = flightGameStart(start);
    stateRef.current = s;
    thrustRef.current = s.thrustCmd;
    flapsRef.current = s.flapsLever;
    speedbrakeRef.current = 0;
    gearRef.current = s.gearDown;
    setGearDown(s.gearDown);
    setControlsKey((k) => k + 1);
    setHud(hudOf(s));
    resetSound();
  }, [start, resetSound]);

  const onRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout({ w: width, h: height });
  };

  // Portrait: the PFD on the top 59% of the screen. Below it, on the left,
  // the ECAM strip over the speedbrake and the thrust quadrant; on the
  // right, the flaps and gear levers over the sidestick. Landscape: a square
  // PFD in the middle, the same two groups either side.
  const W = layout.w;
  const H = layout.h;
  const isLandscape = W > H;
  // iPad (an iOS window at least 600 pt both ways): the same arrangement
  // with a smaller share for the PFD, a taller ECAM strip with its memos
  // and a larger sidestick. Narrow windows (Split View) and other
  // platforms keep the phone layout.
  const tablet = Platform.OS === "ios" && Math.min(W, H) >= TABLET_MIN;
  const pfdW = isLandscape ? Math.min(H, W * (tablet ? TABLET_PFD_SHARE_W : 0.6)) : W;
  const pfdH = isLandscape ? H : Math.round(tablet ? Math.min(W, H * TABLET_PFD_SHARE) : H * PFD_SHARE);
  const ctrlH = isLandscape ? H : H - pfdH;
  const leftW = Math.round(isLandscape ? (W - pfdW) * 0.6 : W * 0.53);
  const rightW = (isLandscape ? W - pfdW : W) - leftW;
  const stripH = Math.round(clamp(ctrlH * (isLandscape ? 0.24 : 0.2), 56, tablet ? 150 : 88));
  const sbW = Math.round(leftW * 0.37);
  const thrW = leftW - sbW;
  // iPad landscape: the levers as tall as their width allows, the column
  // centred in the height.
  const pedH =
    tablet && isLandscape
      ? Math.min(ctrlH - stripH, Math.round(Math.max(thrustLeverHeight(thrW), speedbrakeLeverHeight(sbW))))
      : ctrlH - stripH;
  // The top row is as tall as the gear column (the L/G placard with the
  // LDG GEAR lights tucked under it); the rest is the sidestick's.
  const flapsW = Math.round(rightW * 0.57);
  const gearW = rightW - flapsW;
  const placardH = gearPlacardHeight(gearW);
  const lightsH = gearLightsHeight(gearW - 2 * PAD);
  const topH = Math.round(placardH + LIGHTS_GAP + lightsH);
  const stickZoneH = ctrlH - topH;
  const stickSize = Math.max(80, Math.min(rightW - 2 * PAD, stickZoneH - 2 * PAD));

  const left = (
    <View style={{ width: leftW, height: ctrlH, justifyContent: tablet ? "center" : "flex-start" }}>
      <View style={styles.bezel}>
        <EcamStrip width={leftW - 2 * BEZEL} height={stripH - 2 * BEZEL} data={hud.panel} memos={isLandscape || tablet} />
      </View>
      <View style={styles.row}>
        <SpeedbrakeLever key={`sb${controlsKey}`} width={sbW} height={pedH} onChange={onSpeedbrakeChange} />
        <ThrustLever
          key={`thr${controlsKey}`}
          width={thrW}
          height={pedH}
          leverCl={AIRCRAFT.leverCl}
          leverMct={AIRCRAFT.leverMct}
          onChange={onThrustChange}
          initial={thrustRef.current}
        />
      </View>
    </View>
  );
  const right = (
    <View style={{ width: rightW, height: ctrlH }}>
      <View style={styles.row}>
        <FlapsLever
          key={`fl${controlsKey}`}
          width={flapsW}
          height={topH}
          onChange={onFlapsChange}
          initial={flapsRef.current}
        />
        <View style={{ width: gearW, height: topH }}>
          <GearLever
            width={gearW}
            height={placardH}
            down={gearDown}
            warning={hud.panel.gearNotDown}
            onChange={onGearChange}
          />
          <View style={styles.lights}>
            <GearLights width={gearW - 2 * PAD} gearPos={hud.panel.gearPos} />
          </View>
        </View>
      </View>
      <Sidestick
        size={stickSize}
        zoneWidth={rightW}
        zoneHeight={stickZoneH}
        onChange={onStickChange}
        knobMax={tablet ? 140 : undefined}
      />
    </View>
  );
  // The buttons sit in the FMA's last column (AP/FD/A/THR status, blank in
  // the game), 16.3% of the PFD's design width: reset and close, sound below.
  const btn = clamp((0.163 * Math.min(pfdW, pfdH) - 15) / 2, 20, tablet ? 36 : 28);
  const buttons = (
    <GameButtons
      size={btn}
      muted={muted}
      onReset={onReset}
      onClose={() => router.back()}
      onToggleSound={() => setMuted((m) => !m)}
    />
  );
  const version = <Text style={styles.codeVersion}>code {CODE_VERSION}</Text>;
  const pfd = (
    <PFD width={pfdW} height={pfdH} data={hud.pfd} leverMct={AIRCRAFT.leverMct} corner={buttons} />
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar hidden />
      <View style={styles.root} onLayout={onRootLayout}>
        {W > 0 &&
          (isLandscape ? (
            <View style={[styles.row, styles.pedestal]}>
              {left}
              {pfd}
              {right}
              {version}
            </View>
          ) : (
            <View style={styles.column}>
              {pfd}
              <View style={[styles.row, styles.pedestal, styles.divider]}>
                {left}
                {right}
                <View pointerEvents="none" style={[styles.shade, SHADE]} />
                {version}
              </View>
            </View>
          ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#000",
  },
  root: {
    flex: 1,
    backgroundColor: "#000",
  },
  row: {
    flexDirection: "row",
  },
  column: {
    flex: 1,
    flexDirection: "column",
  },
  pedestal: {
    flex: 1,
    backgroundColor: POSTER_PLATE,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#2a3138",
  },
  bezel: {
    padding: BEZEL,
  },
  shade: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 10,
  },
  lights: {
    marginTop: LIGHTS_GAP,
    alignItems: "center",
  },
  codeVersion: {
    position: "absolute",
    right: 4,
    bottom: 2,
    color: "rgba(255,255,255,0.28)",
    fontSize: 7,
    fontFamily: "Courier",
  },
});
