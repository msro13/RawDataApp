// The windshield drawn by Apple Maps (flyover.ts, modules/apple-flyover;
// a test, decided 20 Nov 2026, the user): satellite imagery in 3D at London
// Heathrow 27L, its camera set from the aircraft's pose on the game's own
// frames (one call in flight at a time), the map cut to the glareshield's
// edge as the game's windshield is. A small line at its top right says what
// MapKit allowed, to tune the view by. iOS builds with the native view only
// (scenery.ts).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { PfdLive, PfdLiveValue } from "@/components/flightgame/pfd/live";
import { PFD_FONT, TYPE, UI } from "@/components/flightgame/theme";
import { AppleFlyoverView, type AppleFlyoverHandle } from "@/modules/apple-flyover";

import { flyoverCamera, flyoverFrame, flyoverOutline, nextPitchCap, PITCH_CAP_START } from "./flyover";
import type { OutsidePose } from "./scene";
import type { Sill } from "./sill";

// Every so many calls, a little more pitch than MapKit last allowed.
const PROBE_EVERY = 30;
const PROBE_DEG = 2;
const NOTE_MS = 500;
const M_TO_FT = 1 / 0.3048;

const poseOf = (v: PfdLive): OutsidePose => ({
  northM: v.northM,
  eastM: v.eastM,
  heightFt: v.altFt,
  eyeFt: v.eyeFt >= 0 ? v.eyeFt : undefined,
  headingDeg: v.headingDeg,
  pitchDeg: v.pitchDeg,
  bankDeg: v.bankDeg,
});

type Props = {
  width: number;
  height: number;
  live: PfdLiveValue;
  topInset?: number; // under the status bar and the game's bar
  sill?: Sill; // the glareshield's edge over the displays (sill.ts)
};

export default function OutsideMapView({ width, height, live, topInset = 0, sill }: Props) {
  const ref = useRef<AppleFlyoverHandle>(null);
  const [note, setNote] = useState("");
  const outline = useMemo(() => flyoverOutline(width, height, sill), [width, height, sill]);
  const mapFrame = useMemo(() => flyoverFrame(width, height), [width, height]);

  useEffect(() => {
    let raf = 0;
    let busy = false;
    let cap = PITCH_CAP_START;
    let calls = 0;
    let noted = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const view = ref.current;
      if (busy || !view) return;
      calls++;
      const camera = flyoverCamera(poseOf(live.get()), calls % PROBE_EVERY === 0 ? cap + PROBE_DEG : cap);
      busy = true;
      view.setCamera(camera).then(
        (used) => {
          busy = false;
          cap = nextPitchCap(cap, camera.pitch, used.pitch);
          const now = Date.now();
          if (now - noted > NOTE_MS) {
            noted = now;
            setNote(`Apple Maps · pitch ${Math.round(used.pitch)}° (asked ${Math.round(camera.pitch)}°) · eye ${Math.round(used.altitude * M_TO_FT)} ft`);
          }
        },
        () => {
          busy = false;
        }
      );
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  return (
    <View pointerEvents="none" style={{ width, height }}>
      <AppleFlyoverView ref={ref} style={StyleSheet.absoluteFill} outline={outline} mapFrame={mapFrame} />
      {note ? <Text style={[styles.note, { top: topInset + 4 }]}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    position: "absolute",
    right: 8,
    ...TYPE.label,
    color: UI.text,
    fontFamily: PFD_FONT,
    textShadowColor: UI.bg,
    textShadowRadius: 3,
  },
});
