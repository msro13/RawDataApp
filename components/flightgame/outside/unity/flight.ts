// The flight as Unity's scene gets it, for the windshield (UnityWindshield.tsx)
// and for what is outside the 3D cockpit (UnityCockpit.tsx): the weather when
// it changes, the pilots' eyes and the attitude on every frame of the app's
// they do. What is sent before Unity's scene has started is dropped, so
// what this returns sends it all again, once Unity says it is ready.
import { useCallback, useEffect, useRef } from "react";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";
import { sceneryHeading, toScenery } from "@/sim/world/runways";

import { poseOf } from "../livePose";
import { eyeHeightM, type OutsideWeather } from "../scene";
import { unityTraffic } from "../taxi";
import { weatherCsv } from "./conditions";
import { toUnity } from "./native";
import { useUnityRunning } from "./running";

const f = (n: number, d: number) => n.toFixed(d);

// Unity's frame: x east, y up, z north of the threshold, m, with its runway,
// airport and land on the scenery's course (runways.ts), 36's.
function poseCsv(live: PfdLiveValue): string {
  const p = poseOf(live.get());
  const { n: z, e: x } = toScenery(p.northM, p.eastM);
  const fields = [f(x, 2), f(eyeHeightM(p), 2), f(z, 2), f(sceneryHeading(p.headingDeg), 3), f(p.pitchDeg, 3), f(p.bankDeg, 3),
    f(p.simSeconds ?? 0, 3), f(p.iasKt ?? 140, 1)];
  // Append local runway poses. Older frameworks read just the first eight fields.
  for (const route of unityTraffic) {
    const { a, r, heading } = route.at(p.taxiSeconds ?? 0);
    fields.push(f(r, 2), f(a, 2), f(heading * 180 / Math.PI, 2));
  }
  return fields.join(",");
}

export function useUnityFlight(live: PfdLiveValue, weather: OutsideWeather) {
  useUnityRunning();
  const sky = weatherCsv(weather);
  const told = useRef(sky);
  useEffect(() => {
    told.current = sky;
    toUnity("OnWeather", sky);
  }, [sky]);

  const lastPose = useRef("");
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const csv = poseCsv(live);
      if (csv === lastPose.current) return;
      lastPose.current = csv;
      toUnity("OnPose", csv);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  return useCallback(() => {
    lastPose.current = "";
    toUnity("OnWeather", told.current);
  }, []);
}
