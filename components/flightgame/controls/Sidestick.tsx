import React, { useMemo, useRef, useState } from "react";
import { Image, Platform, StyleSheet, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

export type SidestickValue = {
  x: number;
  y: number;
};

type Props = {
  size: number; // the drawn stick
  // Touch area, centred on the stick; defaults to the stick's size. A
  // larger area makes the stick easy to grab on small screens.
  zoneWidth?: number;
  zoneHeight?: number;
  onChange: (v: SidestickValue) => void;
  knobMax?: number; // largest knob, px (larger on the iPad)
  // A recessed panel filling the touch area instead of the round well, so
  // the whole area reads as the stick's.
  panel?: boolean;
};

const CENTERING_RETURN = true;
// Knob travel from centre to the stop, as a share of the stick's size. The
// knob follows the thumb one to one, so full deflection is where the knob
// stops; a small stick (narrow phones) keeps at least MIN_TRAVEL dp so it is
// not twitchy. Fine control near neutral comes from the flight law's
// non-linear stick gearing.
const KNOB_TRAVEL_PER_SIZE = 0.4;
const MIN_TRAVEL = 60;
// Pitch only: a touch curve on top of the flight law's gearing. On a phone
// the knob's travel is about 67 dp, so a linear pitch axis gave about four
// times the nz per dp of the old 170 dp travel. Near neutral the curve's
// slope (PITCH_LINEAR) brings back the old feel; full deflection is still
// at the stop. Roll stays linear for its rate.
const PITCH_LINEAR = 0.35;
const pitchCurve = (y: number) => PITCH_LINEAR * y + (1 - PITCH_LINEAR) * y * y * y;

function Sidestick({ size, zoneWidth, zoneHeight, onChange, knobMax = 88, panel = false }: Props) {
  const [value, setValue] = useState<SidestickValue>({ x: 0, y: 0 });

  const travel = Math.max(size * KNOB_TRAVEL_PER_SIZE, MIN_TRAVEL);
  const travelRef = useRef(travel);
  travelRef.current = travel;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const update = (dx: number, dy: number, released: boolean) => {
    if (released && CENTERING_RETURN) {
      const next = { x: 0, y: 0 };
      setValue(next);
      onChangeRef.current(next);
      return;
    }
    const travel = Math.max(travelRef.current, 1);
    const x = Math.max(-1, Math.min(1, dx / travel));
    const y = Math.max(-1, Math.min(1, dy / travel));
    // The knob shows where the thumb is; the command goes through the curve.
    setValue({ x, y });
    onChangeRef.current({ x, y: pitchCurve(y) });
  };

  // Gesture handler (not PanResponder) so the stick and thrust lever can be
  // held at the same time: PanResponder allows only one responder app-wide.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin(() => update(0, 0, false))
        .onUpdate((e) => update(e.translationX, e.translationY, false))
        .onFinalize(() => update(0, 0, true)),
    []
  );

  const knobSize = Math.max(56, Math.min(knobMax, size * 0.46));
  const knobX = value.x * travel;
  const knobY = value.y * travel;

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.zone, { width: zoneWidth ?? size, height: zoneHeight ?? size }]}>
        {panel ? (
          <View style={styles.panel} />
        ) : (
          <View style={[styles.well, WELL, { width: size * 0.84, height: size * 0.84 }]} />
        )}
        <View
          style={[
            styles.knob,
            { width: knobSize, height: knobSize, transform: [{ translateX: knobX }, { translateY: knobY }] },
          ]}
        >
          <Image
            source={require("@/components/flightgame/controls/sidestick.png")}
            style={{ width: "100%", height: "100%", resizeMode: "contain" }}
          />
        </View>
      </View>
    </GestureDetector>
  );
}

// The stick's well in the side console: a recessed disc, lit from above.
const WELL = {
  backgroundColor: "#3a4552",
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "radial-gradient(circle at 50% 42%, #29313b 0%, #333c47 48%, #45515f 78%, #56636f 100%)",
  boxShadow: "inset 0px 3px 7px rgba(0, 0, 0, 0.55), 0px 1px 0px rgba(255, 255, 255, 0.16)",
} as ViewStyle;

const styles = StyleSheet.create({
  zone: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  well: {
    position: "absolute",
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.35)",
  },
  panel: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 6,
    backgroundColor: "#4c5964",
  },
  knob: {
    alignItems: "center",
    justifyContent: "center",
  },
});

// Memoised: the game screen redraws ten times a second for the displays.
export default React.memo(Sidestick);
