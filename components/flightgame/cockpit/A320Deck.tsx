import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { GearLights } from "../controls/GearLever";
import { AutobrakePanel, Dial, FlapsDisplay, Warnings, type PanelData } from "../Ecam";
import type { FcuView } from "../fcu/display";
import GameNavDisplay from "../nd/GameNavDisplay";
import OutsideView from "../outside/OutsideView";
import type { OutsideWeather } from "../outside/scene";
import type { PfdLiveValue } from "../pfd/live";
import PFD from "../pfd/PFD";
import A320Canvas from "./A320Canvas";
import type { GlassData } from "./A350Glass";
import { deckLayout } from "./deckLayout";

type Props = {
  width: number;
  height: number;
  top: number;
  wide: boolean;
  live: PfdLiveValue;
  weather: OutsideWeather;
  gearDown: boolean;
  toggleGear: () => void;
  panel: PanelData;
  fcu: FcuView;
  glass: GlassData;
  isis: (size: number) => React.ReactNode;
  open: (page?: "PFD" | "ND") => void;
  zoom: () => void;
  attention: { warn: boolean; caut: boolean };
  acknowledge: (button: "MASTER_WARN" | "MASTER_CAUT") => void;
  onFailed: () => Promise<void>;
};

export default function A320Deck({ width, height, top, wide, live, weather, gearDown, toggleGear, panel, fcu, glass,
  isis, open, zoom, attention, acknowledge, onFailed }: Props) {
  const [lean, setLean] = useState(0);
  const layout = useMemo(() => deckLayout(width, height, wide, lean), [width, height, wide, lean]);
  const pan = useMemo(() => Gesture.Pan().runOnJS(true).activeOffsetX([-8, 8])
    .onChange(e => setLean(x => Math.max(-0.035, Math.min(0.055, x - e.changeX * 0.1 / width))))
    .onEnd((_e, ok) => { if (ok) setLean(0); }), [width]);
  type Rect = typeof layout.pfd;
  const visible = (box: Rect) => box.left < width && box.left + box.width > 0;
  function face(box: Rect, label: string, press: () => void, content: () => React.ReactNode) {
    if (!visible(box)) return null;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press} style={[styles.face, box]}>
        <View pointerEvents="none">{content()}</View>
      </Pressable>
    );
  }
  const pfd = (box: Rect) => face(box, "Enlarge primary flight display", () => open("PFD"), () => (
    <PFD width={box.width} height={box.height} data={glass.pfd} live={live} ls={glass.ls} leverMct={glass.leverMct} altLaw={glass.altLaw} compactFma />
  ));
  const nd = (box: Rect) => face(box, "Enlarge navigation display", () => open("ND"), () => (
    <GameNavDisplay width={box.width} height={box.height} data={glass.nd} mode={glass.mode} rangeNm={glass.rangeNm} route={glass.route} live={live} />
  ));
  const { engines, systems, brakes, locks, standby } = layout;
  return (
    <GestureDetector gesture={pan}>
      <View style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
        <View pointerEvents="none">
          <OutsideView width={width} height={Math.ceil(layout.lip + 8)} live={live} weather={weather} topInset={top} game />
        </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <A320Canvas width={width} height={height} eye={layout.eye} gearDown={gearDown} weather={weather}
            onFailed={onFailed} dom={{ scrollEnabled: false, style: styles.clear }} />
        </View>
        {pfd(layout.pfd)}
        {nd(layout.nd)}
        {nd(layout.firstOfficerNd)}
        {pfd(layout.firstOfficerPfd)}
        {face(standby, "Open instrument panel", () => open(), () => isis(standby.width))}
        <Pressable style={[styles.at, layout.gear]} accessibilityRole="button" accessibilityLabel={gearDown ? "Raise landing gear" : "Lower landing gear"} onPress={toggleGear} />
        {visible(locks) && <View style={[styles.at, locks]}><GearLights width={locks.width} gearPos={panel.gearPos} /></View>}
        {face(brakes, "Open autobrake controls", () => open(), () => <AutobrakePanel width={brakes.width} height={brakes.height} data={panel} />)}
        {face(engines, "Open engine instruments", () => open(), () => (
          <>
            <View style={styles.row}>
              {[0, 1].map(i => <Dial key={i} w={engines.width * 0.48} n1={panel.n1Pct} tla={panel.tlaN1Pct} reverser={panel.reverser} />)}
            </View>
            <FlapsDisplay w={engines.width} h={engines.height * 0.34} data={panel} />
            <Warnings data={panel} font={engines.width / 16} width={engines.width} height={engines.height} />
          </>
        ))}
        {face(systems, "Open wheel and brake controls", () => open(), () => (
          <View style={{ width: systems.width, alignItems: "center", gap: systems.height / 12 }}>
            <Text style={{ color: "white", fontSize: systems.width / 10 }}>WHEEL</Text>
            <GearLights width={systems.width * 0.55} gearPos={panel.gearPos} />
            <Text style={{ color: "#47ff9a", fontSize: systems.width / 13 }}>AUTO BRK {panel.autobrake}{panel.decel ? "  DECEL" : ""}</Text>
          </View>
        ))}
        <Pressable style={[styles.at, layout.glare]} onPress={zoom} accessibilityLabel="Open FCU" accessibilityRole="button" />
        {layout.masters.map(({ warn, caut }, i) => (
          <React.Fragment key={i}>
            <Pressable accessibilityLabel="Master warning" onPress={() => acknowledge("MASTER_WARN")} style={[styles.at, warn, attention.warn && { backgroundColor: "#ff321c" }]} />
            <Pressable accessibilityLabel="Master caution" onPress={() => acknowledge("MASTER_CAUT")} style={[styles.at, caut, attention.caut && { backgroundColor: "#ffb635" }]} />
          </React.Fragment>
        ))}
        <View pointerEvents="none" style={[styles.face, layout.fcu, styles.row]}>
          {[fcu.spd, fcu.hdg, fcu.alt, fcu.vs].map((field, i) => <Text key={i} style={{ color: "#ffcb81", fontSize: layout.fcu.height * 0.69 }}>{field.text}</Text>)}
        </View>
        {layout.baro.map((box, i) => <Text key={i} style={[styles.at, box, { backgroundColor: "black", color: "#ffcb81", fontSize: box.width / 3 }]}>1013</Text>)}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  at: { position: "absolute" },
  clear: { flex: 1, backgroundColor: "transparent" },
  face: { position: "absolute", overflow: "hidden", backgroundColor: "#030507", justifyContent: "center" },
  row: { flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
});
