// Engine and system readouts beside the levers, in place of the E/WD: a real
// PFD shows none of them. Engine N1 with the reverser, the slats/flaps
// position, memos and the L/G GEAR NOT DOWN warning.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { tightenDots } from "@/components/flightgame/pfd/prims";
import { confId } from "@/sim/aircraft/aero";
import type { AircraftProfile, AutobrakeMode } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import { gearNotDown } from "@/sim/aircraft/warnings";
import { M_TO_FT } from "@/sim/units";

export type PanelData = {
  n1Pct: number;
  reverser: number; // 0 stowed … 1 deployed
  conf: string; // slats/flaps configuration selected
  confMoving: boolean;
  speedBrake: boolean;
  spoilersArmed: boolean;
  groundSpoilers: boolean; // extended
  autobrake: AutobrakeMode;
  decel: boolean; // autobrake braking
  gearPos: number;
  gearNotDown: boolean;
};

// The game's runway is at sea level, so altitude is height.
export function panelData(p: AircraftProfile, s: AircraftState): PanelData {
  return {
    n1Pct: s.n1 * 100,
    reverser: s.reverser,
    conf: confId(p, s.confTarget),
    confMoving: s.confPos !== s.confTarget,
    speedBrake: s.speedbrakePos > 0.01,
    spoilersArmed: s.spoilersArmed,
    groundSpoilers: s.groundSpoilerPos > 0,
    autobrake: s.autobrake,
    decel: s.autobrakeActive,
    gearPos: s.gearPos,
    gearNotDown: gearNotDown(p, s, -s.z * M_TO_FT),
  };
}

const C = {
  white: "#ffffff",
  green: "#3fe05c",
  cyan: "#45d3f7",
  amber: "#ffa424",
  red: "#ff3b30",
};
const FONT = "B612Mono";

export function EngineReadout({ data }: { data: PanelData }) {
  const rev = data.reverser > 0;
  return (
    <View style={styles.engine}>
      <View style={styles.engineHead}>
        <Text style={styles.engineLabel}>N1</Text>
        {rev && (
          <Text
            style={[
              styles.rev,
              {
                color: data.reverser >= 1 ? C.green : C.amber,
                borderColor: data.reverser >= 1 ? C.green : C.amber,
              },
            ]}
          >
            REV
          </Text>
        )}
      </View>
      <Text style={styles.engineValue}>
        {tightenDots(data.n1Pct.toFixed(1), -2.5)}
        <Text style={styles.engineUnit}> %</Text>
      </Text>
    </View>
  );
}

export function Memos({ data }: { data: PanelData }) {
  return (
    <View style={styles.memos}>
      <Text style={styles.line}>
        <Text style={{ color: C.white }}>FLAP </Text>
        <Text style={{ color: data.confMoving ? C.cyan : C.green }}>{data.conf}</Text>
      </Text>
      {data.gearNotDown && <Text style={[styles.line, { color: C.red }]}>L/G GEAR NOT DOWN</Text>}
      {data.speedBrake && <Text style={[styles.line, { color: C.green }]}>SPEED BRK</Text>}
      {data.spoilersArmed && !data.groundSpoilers && (
        <Text style={[styles.line, { color: C.green }]}>GND SPLRS ARMED</Text>
      )}
      {data.autobrake !== "OFF" && (
        <Text style={styles.line}>
          <Text style={{ color: C.white }}>A/BRK {data.autobrake} </Text>
          <Text style={{ color: data.decel ? C.green : C.cyan }}>{data.decel ? "DECEL" : "ON"}</Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  engine: {
    minWidth: 80,
  },
  engineHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  engineLabel: {
    color: C.white,
    fontFamily: FONT,
    fontSize: 14,
  },
  rev: {
    fontFamily: FONT,
    fontSize: 11,
    borderWidth: 1,
    paddingHorizontal: 3,
    lineHeight: 14,
  },
  engineValue: {
    color: C.green,
    fontFamily: FONT,
    fontSize: 24,
  },
  engineUnit: {
    color: C.cyan,
    fontSize: 14,
  },
  memos: {
    flexShrink: 1,
  },
  line: {
    fontFamily: FONT,
    fontSize: 11,
    lineHeight: 14,
  },
});
