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
import GearLever from "@/components/flightgame/controls/GearLever";
import Sidestick, {
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import SpeedbrakeLever from "@/components/flightgame/controls/SpeedbrakeLever";
import ThrustLever from "@/components/flightgame/controls/ThrustLever";
import { EngineReadout, Memos, panelData, type PanelData } from "@/components/flightgame/Ecam";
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
const SPEEDBRAKE_W = [46, 50];
const FLAPS_W = [52, 58];
const GAP = 5;
const PAD = 8;
const STRIP_H = 74; // gear lever, N1 and memos under the levers (portrait)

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

  // The PFD is square, as in the cockpit. Portrait: PFD on top, the pedestal
  // levers and the sidestick below, then the gear lever and readouts.
  // Landscape: levers and readouts left of the PFD, sidestick and gear right.
  const isLandscape = layout.w > layout.h;
  const pfdSide = isLandscape
    ? Math.min(layout.h, layout.w * 0.6)
    : Math.min(layout.w, layout.h * 0.6);
  // Landscape: the three levers get more room than the stick.
  const leftW = isLandscape ? (layout.w - pfdSide) * 0.57 : layout.w;
  const rightW = isLandscape ? layout.w - pfdSide - leftW : layout.w;
  const leverRowH = layout.h - pfdSide - STRIP_H;
  const narrow = (isLandscape ? leftW : layout.w) < 380 ? 0 : 1;
  const sbW = SPEEDBRAKE_W[narrow];
  const flapsW = FLAPS_W[narrow];

  const leverW = isLandscape
    ? clamp(leftW - sbW - flapsW - 2 * GAP - 2 * PAD, 110, 150)
    : clamp(layout.w * 0.33, 126, 150);
  const leverH = isLandscape ? layout.h * 0.64 : Math.min(leverRowH - 16, 330);
  const clusterW = PAD + sbW + leverW + flapsW + 2 * GAP;
  // Portrait: the stick's touch area is the whole column right of the
  // levers, however small the drawn stick.
  const stickZoneW = isLandscape ? rightW : layout.w - clusterW - PAD;
  const stickZoneH = isLandscape ? layout.h * 0.6 : leverRowH;
  const stickSize = isLandscape
    ? Math.min(rightW * 0.85, layout.h * 0.55)
    : Math.min(stickZoneW - 12, layout.w * 0.5, leverRowH * 0.85);
  const gearH = isLandscape ? Math.min(64, layout.h * 0.18) : STRIP_H - 12;

  const levers = (
    <View style={styles.cluster}>
      <SpeedbrakeLever
        key={`sb${controlsKey}`}
        width={sbW}
        height={Math.max(leverH, 120)}
        onChange={onSpeedbrakeChange}
      />
      <ThrustLever
        key={`thr${controlsKey}`}
        width={leverW}
        height={Math.max(leverH, 120)}
        leverCl={AIRCRAFT.leverCl}
        leverMct={AIRCRAFT.leverMct}
        onChange={onThrustChange}
        initial={thrustRef.current}
      />
      <FlapsLever
        key={`fl${controlsKey}`}
        width={flapsW}
        height={Math.max(leverH, 120)}
        onChange={onFlapsChange}
      />
    </View>
  );
  const gear = (
    <GearLever
      height={gearH}
      down={gearDown}
      gearPos={hud.panel.gearPos}
      warning={hud.panel.gearNotDown}
      onChange={onGearChange}
    />
  );
  const engine = <EngineReadout data={hud.panel} />;
  const memos = <Memos data={hud.panel} />;
  const buttons = (
    <View style={styles.buttons}>
      <TouchableOpacity style={styles.iconBtn} onPress={onReset} hitSlop={12}>
        <Text style={styles.iconText}>⟲</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()} hitSlop={12}>
        <Text style={styles.iconText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
  const version = <Text style={styles.codeVersion}>code {CODE_VERSION}</Text>;
  const pfdProps = { data: hud.pfd, leverMct: AIRCRAFT.leverMct };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar hidden />
      <View style={styles.root} onLayout={onRootLayout}>
        {layout.w > 0 &&
          (isLandscape ? (
            <View style={styles.row}>
              <View style={[styles.side, { width: leftW }]}>
                {levers}
                <View style={styles.readoutsBelow}>
                  {engine}
                  {memos}
                </View>
              </View>
              <PFD width={pfdSide} height={layout.h} {...pfdProps} />
              <View style={[styles.side, { width: rightW }]}>
                {buttons}
                <Sidestick
                  size={stickSize}
                  zoneWidth={stickZoneW}
                  zoneHeight={stickZoneH}
                  onChange={onStickChange}
                />
                <View style={styles.gearBelow}>{gear}</View>
                {version}
              </View>
            </View>
          ) : (
            <View style={styles.column}>
              <PFD width={layout.w} height={pfdSide} {...pfdProps} />
              <View style={styles.controls}>
                <View style={[styles.leverRow, { height: leverRowH }]}>
                  <View style={styles.clusterCol}>{levers}</View>
                  <Sidestick
                    size={stickSize}
                    zoneWidth={stickZoneW}
                    zoneHeight={stickZoneH}
                    onChange={onStickChange}
                  />
                </View>
                <View style={[styles.strip, { height: STRIP_H }]}>
                  {gear}
                  {engine}
                  {memos}
                </View>
                {buttons}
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
  side: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111",
  },
  controls: {
    flex: 1,
    width: "100%",
    backgroundColor: "#111",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  leverRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  cluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: GAP,
  },
  clusterCol: {
    paddingLeft: PAD,
    paddingRight: PAD,
  },
  strip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  readoutsBelow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: 8,
  },
  gearBelow: {
    marginTop: 12,
  },
  buttons: {
    position: "absolute",
    top: 10,
    right: 12,
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
  },
  iconText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  codeVersion: {
    position: "absolute",
    right: 14,
    top: 46,
    color: "rgba(255,255,255,0.4)",
    fontSize: 9,
    fontFamily: "Courier",
  },
});
