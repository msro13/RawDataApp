// The tilt control's sensor (tilt.ts): the accelerometer with gravity,
// about 60 times a second while it is on, smoothed, turned into the stick.
// Neutral is taken from the next reading when it comes on and each time
// `centre` is called (the game calls it as a landing starts and on reset).
//
// expo-sensors is a native module: a build without it (an update reaching
// an older binary) has no tilt, and the sidestick stays.
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { useSharedValue, type SharedValue } from "react-native-reanimated";

import type { SidestickValue } from "./Sidestick";
import { smoothReading, TILT, tiltNeutral, tiltStick, type GravitySign, type TiltNeutral, type Vec3 } from "./tilt";

type Reading = { accelerationIncludingGravity: Vec3 | null };
type Motion = {
  subscribe: (l: (m: Reading) => void) => () => void;
  request: () => Promise<unknown>;
};

const UPDATE_MS = 16;
// Expo on iOS gives the down vector (CoreMotion's gravity × +g); the web
// and Android the up vector.
const GRAVITY_SIGN: GravitySign = Platform.OS === "ios" ? -1 : 1;

// The phone's: expo-sensors. The web's: the browser's devicemotion events
// (expo-sensors' web module does not pass them on); on iOS Safari they come
// only once the user allows them, asked on a tap.
let motion: Motion | null | undefined;
function deviceMotion(): Motion | null {
  if (motion !== undefined) return motion;
  motion = null;
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") return motion;
    const Dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    motion = {
      subscribe: (l) => {
        const on = (e: DeviceMotionEvent) => {
          const a = e.accelerationIncludingGravity;
          l({ accelerationIncludingGravity: a && a.x !== null && a.y !== null && a.z !== null ? { x: a.x, y: a.y, z: a.z } : null });
        };
        window.addEventListener("devicemotion", on);
        return () => window.removeEventListener("devicemotion", on);
      },
      request: () => Dm.requestPermission?.() ?? Promise.resolve("granted"),
    };
    return motion;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const dm = require("expo-sensors").DeviceMotion as {
      addListener: (l: (m: Reading) => void) => { remove: () => void };
      setUpdateInterval: (ms: number) => void;
      requestPermissionsAsync: () => Promise<unknown>;
    };
    motion = {
      subscribe: (l) => {
        dm.setUpdateInterval(UPDATE_MS);
        const sub = dm.addListener(l);
        return () => sub.remove();
      },
      request: () => dm.requestPermissionsAsync(),
    };
  } catch {
    motion = null;
  }
  return motion;
}


export type Tilt = {
  ready: boolean; // readings are coming
  centre: () => void; // neutral from the next reading
  request: () => void; // ask for the sensor (the web on iOS asks the user)
  stick: SharedValue<SidestickValue>; // for the indicator
};

export function useTilt({
  active,
  landscape,
  scale,
  onStick,
}: {
  active: boolean;
  landscape: boolean;
  scale: number; // the stick sensitivity's travel scale
  onStick: (v: SidestickValue) => void;
}): Tilt {
  const [ready, setReady] = useState(false);
  const stick = useSharedValue<SidestickValue>({ x: 0, y: 0 });
  const centreNext = useRef(true);
  const opts = useRef({ landscape, scale, onStick });
  useEffect(() => {
    opts.current = { landscape, scale, onStick };
  });

  useEffect(() => {
    const m = deviceMotion();
    if (!active || !m) return;
    centreNext.current = true;
    let reading: Vec3 | null = null;
    let last = 0;
    let neutral: TiltNeutral | null = null;
    let stop: (() => void) | null = null;
    try {
      stop = m.subscribe((e) => {
        const a = e.accelerationIncludingGravity;
        if (!a || !Number.isFinite(a.x + a.y + a.z)) return;
        const now = Date.now() / 1000;
        reading = smoothReading(reading, a, last > 0 ? now - last : 0);
        last = now;
        const o = opts.current;
        if (centreNext.current || !neutral) {
          neutral = tiltNeutral(reading, o.landscape, GRAVITY_SIGN);
          centreNext.current = false;
          setReady(true);
        }
        const s = tiltStick(reading, neutral, TILT, o.scale);
        stick.value = s;
        o.onStick(s);
      });
    } catch {
      return;
    }
    return () => {
      stop?.();
      stick.value = { x: 0, y: 0 };
      opts.current.onStick({ x: 0, y: 0 });
    };
  }, [active, stick]);

  const centre = useCallback(() => {
    centreNext.current = true;
  }, []);
  const request = useCallback(() => {
    deviceMotion()
      ?.request()
      .catch(() => undefined);
  }, []);
  return { ready, centre, request, stick };
}
