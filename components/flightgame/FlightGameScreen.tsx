import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  LayoutChangeEvent,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

import FlapsLever from "@/components/flightgame/controls/FlapsLever";
import GearLever, { GearLights } from "@/components/flightgame/controls/GearLever";
import { PANEL } from "@/components/flightgame/controls/pedestal";
import Sidestick, {
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import SpeedbrakeLever from "@/components/flightgame/controls/SpeedbrakeLever";
import ThrustLever from "@/components/flightgame/controls/ThrustLever";
import { EcamStrip, panelData, type PanelData } from "@/components/flightgame/Ecam";
import PFD, { type PFDData } from "@/components/flightgame/pfd/PFD";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { pfdData } from "@/components/flightgame/pfd/pfdData";
import { step } from "@/sim/aircraft/integrator";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { flightGameStart } from "@/sim/headless/scenarios";

// The free-flight game flies the A320 of the training session: slats and
// flaps, gear, speedbrakes, reversers and autobrake.
const AIRCRAFT = A320CEO_CFM56;

const HUD_EVERY_N_FRAMES = 6; // ~10 Hz UI refresh on a 60 Hz physics loop
const CODE_VERSION =
  (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";

type Hud = { pfd: PFDData; panel: PanelData };
const hudOf = (s: AircraftState): Hud => ({
  pfd: pfdData(AIRCRAFT, s),
  panel: panelData(AIRCRAFT, s),
});

// Width of the speedbrake and flaps levers beside the thrust quadrant
// (narrower on small phones).
const SPEEDBRAKE_W = [50, 56];
const FLAPS_W = [56, 60];
const GAP = 5;
const PAD = 6;
// Portrait: the PFD's share of the screen height.
const PFD_SHARE = 0.65;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export default function FlightGameScreen() {
  const router = useRouter();
  const [layout, setLayout] = useState({ w: 0, h: 0 });

  const stickRef = useRef<SidestickValue>({ x: 0, y: 0 });
  // Level at 3,000 ft on the localizer, clean with the gear up, ground
  // spoilers armed and autobrake LO (headless twin: a320-game-approach).
  const stateRef = useRef<AircraftState>(flightGameStart());
  const thrustRef = useRef<number>(stateRef.current.thrustCmd);
  const flapsRef = useRef(0);
  const speedbrakeRef = useRef(0);
  const gearRef = useRef(false);
  const [gearDown, setGearDown] = useState(false);
  // Remounts the levers on reset so their graphics match the new state.
  const [controlsKey, setControlsKey] = useState(0);
  const frameCountRef = useRef(0);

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
    }, [])
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const onReset = useCallback(() => {
    stateRef.current = flightGameStart();
    thrustRef.current = stateRef.current.thrustCmd;
    flapsRef.current = 0;
    speedbrakeRef.current = 0;
    gearRef.current = false;
    setGearDown(false);
    setControlsKey((k) => k + 1);
    setHud(hudOf(stateRef.current));
  }, []);

  const onRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout({ w: width, h: height });
  };

  // Portrait: the PFD fills the top 65% of the screen (taller than wide);
  // below it the ECAM strip, the pedestal levers, and on the right the gear
  // lever, its lights and the sidestick. Landscape: a square PFD in the
  // middle, the strip and levers on its left, gear and stick on its right.
  const W = layout.w;
  const H = layout.h;
  const isLandscape = W > H;
  const pfdW = isLandscape ? Math.min(H, W * 0.6) : W;
  const pfdH = isLandscape ? H : Math.round(H * PFD_SHARE);
  const ctrlH = H - pfdH;
  const leftW = isLandscape ? (W - pfdW) * 0.6 : W - clamp(W * 0.25, 92, 128);
  const rightW = isLandscape ? W - pfdW - leftW : W - leftW;
  const stripH = isLandscape ? clamp(H * 0.22, 66, 90) : clamp(ctrlH * 0.24, 62, 80);
  const pedH = (isLandscape ? H : ctrlH) - stripH;
  const narrow = leftW < 300 ? 0 : 1;
  const sbW = SPEEDBRAKE_W[narrow];
  const flapsW = FLAPS_W[narrow];
  const leverH = Math.max(pedH - 2 * PAD, 120);
  const leverW = clamp(leftW - sbW - flapsW - 2 * GAP - 2 * PAD, 110, 200);
  const gearW = clamp(rightW * 0.62, 52, 76);
  const gearH = clamp(isLandscape ? H * 0.3 : ctrlH * 0.42, 96, 150);
  const lightsH = 34;
  const stickZoneH = (isLandscape ? H : ctrlH) - gearH - lightsH - 3 * PAD;
  const stickSize = Math.max(80, Math.min(rightW - 8, stickZoneH));

  const levers = (
    <View style={[styles.cluster, { padding: PAD }]}>
      <SpeedbrakeLever
        key={`sb${controlsKey}`}
        width={sbW}
        height={leverH}
        onChange={onSpeedbrakeChange}
      />
      <ThrustLever
        key={`thr${controlsKey}`}
        width={leverW}
        height={leverH}
        leverCl={AIRCRAFT.leverCl}
        leverMct={AIRCRAFT.leverMct}
        onChange={onThrustChange}
        initial={thrustRef.current}
      />
      <FlapsLever
        key={`fl${controlsKey}`}
        width={flapsW}
        height={leverH}
        onChange={onFlapsChange}
      />
    </View>
  );
  const rightColumn = (
    <View style={[styles.rightCol, { width: rightW, paddingTop: PAD }]}>
      <GearLever
        width={gearW}
        height={gearH}
        down={gearDown}
        warning={hud.panel.gearNotDown}
        onChange={onGearChange}
      />
      <View style={{ height: lightsH, justifyContent: "center" }}>
        <GearLights width={rightW - 8} gearPos={hud.panel.gearPos} />
      </View>
      <Sidestick
        size={stickSize}
        zoneWidth={rightW}
        zoneHeight={stickZoneH}
        onChange={onStickChange}
      />
    </View>
  );
  const strip = <EcamStrip width={leftW} height={stripH} data={hud.panel} />;
  // The buttons sit in the FMA's last column (AP/FD/A/THR status, blank in
  // the game), 16.3% of the PFD's design width.
  const btn = clamp((0.163 * Math.min(pfdW, pfdH) - 15) / 2, 20, 28);
  const btnStyle = [styles.iconBtn, { width: btn, height: btn, borderRadius: btn / 2 }];
  const iconStyle = [styles.iconText, { fontSize: btn * 0.54 }];
  const buttons = (
    <View style={styles.buttons}>
      <TouchableOpacity style={btnStyle} onPress={onReset} hitSlop={10}>
        <Text style={iconStyle}>⟲</Text>
      </TouchableOpacity>
      <TouchableOpacity style={btnStyle} onPress={() => router.back()} hitSlop={10}>
        <Text style={iconStyle}>✕</Text>
      </TouchableOpacity>
    </View>
  );
  const version = <Text style={styles.codeVersion}>code {CODE_VERSION}</Text>;
  const pfdProps = { data: hud.pfd, leverMct: AIRCRAFT.leverMct };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar hidden />
      <View style={styles.root} onLayout={onRootLayout}>
        {W > 0 &&
          (isLandscape ? (
            <View style={styles.row}>
              <View style={[PANEL, { width: leftW }]}>
                {strip}
                {levers}
              </View>
              <PFD width={pfdW} height={pfdH} {...pfdProps} corner={buttons} />
              <View style={[PANEL, { width: rightW }]}>
                {rightColumn}
                {version}
              </View>
            </View>
          ) : (
            <View style={styles.column}>
              <PFD width={W} height={pfdH} {...pfdProps} corner={buttons} />
              <View style={[styles.controls, PANEL, { height: ctrlH }]}>
                <View style={{ width: leftW }}>
                  {strip}
                  {levers}
                </View>
                {rightColumn}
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
    flex: 1,
    flexDirection: "row",
  },
  column: {
    flex: 1,
    flexDirection: "column",
  },
  controls: {
    width: "100%",
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#2a3138",
  },
  cluster: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: GAP,
  },
  rightCol: {
    alignItems: "center",
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 5,
    padding: 5,
  },
  iconBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  iconText: {
    color: "#fff",
    fontWeight: "bold",
  },
  codeVersion: {
    position: "absolute",
    right: 4,
    bottom: 2,
    color: "rgba(255,255,255,0.45)",
    fontSize: 8,
    fontFamily: "Courier",
  },
});
