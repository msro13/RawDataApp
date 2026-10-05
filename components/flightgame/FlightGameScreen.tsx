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

import Sidestick, {
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import ThrustLever from "@/components/flightgame/controls/ThrustLever";
import PFD, { type PFDData } from "@/components/flightgame/pfd/PFD";
import { tightenDots } from "@/components/flightgame/pfd/prims";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { pfdData } from "@/components/flightgame/pfd/pfdData";
import { initialState, step } from "@/sim/aircraft/integrator";
import { A350_900 } from "@/sim/aircraft/profiles/a350-900";
import type { AircraftState } from "@/sim/aircraft/state";

// The free-flight game flies the A350-900.
const AIRCRAFT = A350_900;

const HUD_EVERY_N_FRAMES = 6; // ~10 Hz UI refresh on a 60 Hz physics loop
const CODE_VERSION =
  (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";

const toPFDData = (s: AircraftState): PFDData => pfdData(AIRCRAFT, s);

export default function FlightGameScreen() {
  const router = useRouter();
  const [layout, setLayout] = useState({ w: 0, h: 0 });

  const stickRef = useRef<SidestickValue>({ x: 0, y: 0 });
  const stateRef = useRef<AircraftState>(initialState(AIRCRAFT));
  const thrustRef = useRef<number>(stateRef.current.thrustCmd);
  // Remounts the thrust lever on reset so its graphic matches thrustRef.
  const [leverKey, setLeverKey] = useState(0);
  const frameCountRef = useRef(0);

  const [pfdData, setPfdData] = useState<PFDData>(() =>
    toPFDData(stateRef.current)
  );

  const onStickChange = useCallback((v: SidestickValue) => {
    stickRef.current = v;
  }, []);

  const onThrustChange = useCallback((t: number) => {
    thrustRef.current = t;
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
        },
        dt
      );
      frameCountRef.current = (frameCountRef.current + 1) % HUD_EVERY_N_FRAMES;
      if (frameCountRef.current === 0) {
        setPfdData(toPFDData(stateRef.current));
      }
    }, [])
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const onReset = useCallback(() => {
    stateRef.current = initialState(AIRCRAFT);
    thrustRef.current = stateRef.current.thrustCmd;
    setLeverKey((k) => k + 1);
    setPfdData(toPFDData(stateRef.current));
  }, []);

  const onRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout({ w: width, h: height });
  };

  // The PFD is square, as in the cockpit. Portrait: PFD on top, controls
  // below. Landscape: PFD in the middle, lever on the left, stick on the
  // right.
  const isLandscape = layout.w > layout.h;
  const pfdSide = isLandscape
    ? Math.min(layout.h, layout.w * 0.6)
    : Math.min(layout.w, layout.h * 0.6);

  const portraitControlsH = layout.h - pfdSide;
  const sideW = (layout.w - pfdSide) / 2;

  const leverW = isLandscape ? Math.min(150, sideW - 16) : 150;
  const leverH = isLandscape ? layout.h * 0.72 : Math.min(portraitControlsH - 40, 320);
  const stickSize = isLandscape
    ? Math.min(sideW * 0.9, layout.h * 0.7)
    : Math.min(layout.w - leverW - 40, layout.w * 0.5, portraitControlsH * 0.75);

  const lever = (
    <ThrustLever
      key={leverKey}
      width={leverW}
      height={Math.max(leverH, 120)}
      onChange={onThrustChange}
      initial={thrustRef.current}
    />
  );
  const engine = <EngineReadout n1Pct={pfdData.n1Pct} speedBrakes={pfdData.speedBrakes} />;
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

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar hidden />
      <View style={styles.root} onLayout={onRootLayout}>
        {layout.w > 0 &&
          (isLandscape ? (
            <View style={styles.row}>
              <View style={[styles.side, { width: sideW }]}>
                {lever}
                <View style={styles.engineBelow}>{engine}</View>
                {version}
              </View>
              <PFD width={pfdSide} height={layout.h} data={pfdData} />
              <View style={[styles.side, { width: sideW }]}>
                {buttons}
                <Sidestick size={stickSize} onChange={onStickChange} />
              </View>
            </View>
          ) : (
            <View style={styles.column}>
              <PFD width={layout.w} height={pfdSide} data={pfdData} />
              <View style={[styles.controls, { height: portraitControlsH }]}>
                <View style={styles.leverCol}>{lever}</View>
                <View style={[styles.engineCorner, { left: leverW + 20 }]}>{engine}</View>
                <View style={styles.spacer} />
                <View style={styles.stickCol}>
                  <Sidestick size={stickSize} onChange={onStickChange} />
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

// Engine and memo readouts beside the thrust lever, in place of the ECAM:
// a real PFD shows neither.
function EngineReadout({ n1Pct, speedBrakes }: { n1Pct: number; speedBrakes: boolean }) {
  return (
    <View style={styles.engine}>
      <Text style={styles.engineLabel}>N1</Text>
      <Text style={styles.engineValue}>
        {tightenDots(n1Pct.toFixed(1), -2.5)}
        <Text style={styles.engineUnit}> %</Text>
      </Text>
      {speedBrakes && <Text style={styles.memo}>SPEED BRK</Text>}
    </View>
  );
}

const PANEL_FONT = "B612Mono";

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
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  spacer: {
    flex: 1,
  },
  leverCol: {
    paddingLeft: 10,
  },
  stickCol: {
    alignItems: "center",
    justifyContent: "center",
    paddingRight: 12,
  },
  engine: {
    marginLeft: 4,
    minWidth: 88,
  },
  engineCorner: {
    position: "absolute",
    top: 14,
  },
  engineBelow: {
    marginTop: 10,
    flexDirection: "row",
  },
  engineLabel: {
    color: "#ffffff",
    fontFamily: PANEL_FONT,
    fontSize: 14,
  },
  engineValue: {
    color: "#3fe05c",
    fontFamily: PANEL_FONT,
    fontSize: 24,
  },
  engineUnit: {
    color: "#45d3f7",
    fontSize: 14,
  },
  memo: {
    marginTop: 8,
    color: "#3fe05c",
    fontFamily: PANEL_FONT,
    fontSize: 13,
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
    left: 6,
    bottom: 4,
    color: "rgba(255,255,255,0.4)",
    fontSize: 9,
    fontFamily: "Courier",
  },
});
