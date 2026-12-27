// The web windshield's views along the final, drawn in a browser by
// preview.mjs, to see the scenery round short final without the app (the
// Unity windshield's own are Editor/WindshieldPreview.cs's, on a desktop
// Unity). Each shot: metres along the runway from its threshold (negative
// before it) and right of its centreline, feet above it, the heading from
// the runway's course, the pitch; on the 3° path unless its height is given.
import { Windshield3D } from "@/components/flightgame/outside/three/Windshield3D";
import { RainGlass } from "@/components/flightgame/outside/RainGlass";
import { DAYLIGHT, type Conditions } from "@/components/flightgame/setup/conditions";
import { approachWeather } from "@/components/flightgame/setup/weather";
import { GAME_ILS } from "@/sim/world/runways";

declare global {
  interface Window {
    __done?: boolean;
    __error?: string;
    __shots?: { name: string; triangles: number; calls: number }[];
    __draw?: (name: string) => { triangles: number; calls: number };
  }
}

type Shot = {
  name: string;
  alongM: number;
  rightM?: number;
  heightFt?: number;
  headingDeg?: number;
  pitchDeg?: number;
  taxiSeconds?: number;
  conditions?: Conditions;
};

// The glide path's height (3°, aiming 300 m past the threshold, the eye
// 56 ft over the wheels' path at the threshold), ft.
const onPath = (along: number) => ((-along + 300) * Math.tan((3 * Math.PI) / 180)) / 0.3048 + 6;

export const SHOTS: Shot[] = [
  { name: "rain-dawn", alongM: -1000, conditions: { rain: "steady", timeOfDay: "dawn" } },
  { name: "rain-night", alongM: -600, conditions: { rain: "heavy", timeOfDay: "night" } },
  { name: "rain-steady", alongM: -1800, conditions: { rain: "steady", timeOfDay: "morning" } },
  { name: "rollout-wet", alongM: 500, heightFt: 5, pitchDeg: 0, conditions: { rain: "steady", timeOfDay: "dusk" } },
  { name: "morning", alongM: -1200, conditions: { rain: "off", timeOfDay: "morning" } },
  { name: "dusk", alongM: -1200, conditions: { rain: "off", timeOfDay: "dusk" } },
  { name: "night", alongM: -1200, conditions: { rain: "off", timeOfDay: "night" } },
  { name: "interchange", alongM: -1660, heightFt: 2150, pitchDeg: -56 },
  { name: "challenge", alongM: -2050 },
  { name: "lake", alongM: -1500, rightM: -40, headingDeg: 16, heightFt: 1190, pitchDeg: 0 },
  { name: "lake-low", alongM: 1290, rightM: 540, headingDeg: 57, heightFt: 215, pitchDeg: -3 },
  { name: "lake-dawn", alongM: 1230, rightM: 485, headingDeg: 77, heightFt: 158, pitchDeg: 4.1, conditions: { rain: "off", timeOfDay: "dawn" } },
  { name: "freight", alongM: -3200, heightFt: 2850, pitchDeg: -52 },
  { name: "traffic", alongM: -575, heightFt: 125, taxiSeconds: 21 },
  { name: "holding", alongM: -290, rightM: -10, heightFt: 65, headingDeg: -19, taxiSeconds: 40 },
  { name: "apron", alongM: 810, rightM: -55, headingDeg: -29, heightFt: 270, pitchDeg: -7, taxiSeconds: 28 },
  { name: "rescue", alongM: -385, rightM: 20, heightFt: 320, headingDeg: 27, pitchDeg: -7 },
  { name: "final-2nm", alongM: -3700 },
  { name: "final-1nm", alongM: -1850 },
  { name: "final-500ft", alongM: -2600 + 0 },
  { name: "final-300ft", alongM: -1500 },
  { name: "final-200ft", alongM: -900 },
  { name: "final-100ft", alongM: -350 },
  {
    name: "short-final-left",
    alongM: -1200,
    rightM: -60,
    headingDeg: -18,
    pitchDeg: 1,
  },
  {
    name: "short-final-right",
    alongM: -1400,
    rightM: 40,
    headingDeg: 20,
    pitchDeg: 1,
  },
  {
    name: "overhead",
    alongM: -2300,
    rightM: 0,
    heightFt: 2600,
    headingDeg: 0,
    pitchDeg: -40,
  },
];

async function main() {
  const W = Number(new URLSearchParams(location.search).get("w") ?? 1600);
  const H = Number(new URLSearchParams(location.search).get("h") ?? 660);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  Object.assign(canvas.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: `${W}px`,
    height: `${H}px`,
  });
  document.body.appendChild(canvas);
  const ils = GAME_ILS;
  const c = ils.runwayCourseRad;
  const view = await Windshield3D.create(canvas, { forceWebGL: true });
  view.setSize(W, H, 1);
  const pane = canvas.cloneNode() as HTMLCanvasElement;
  document.body.appendChild(pane);
  const ctx = pane.getContext("2d")!;
  const glass = new RainGlass();
  const info = (
    view as unknown as {
      renderer: {
        info: {
          render: { triangles: number; drawCalls?: number; calls?: number };
        };
      };
    }
  ).renderer.info;
  window.__draw = (name: string) => {
    const s = SHOTS.find((x) => x.name === name)!;
    const right = s.rightM ?? 0;
    const pose = {
      taxiSeconds: s.taxiSeconds ?? 0,
      northM: ils.thresholdX_m + s.alongM * Math.cos(c) - right * Math.sin(c),
      eastM: ils.thresholdY_m + s.alongM * Math.sin(c) + right * Math.cos(c),
      heightFt: s.heightFt ?? onPath(s.alongM),
      headingDeg: (c * 180) / Math.PI + (s.headingDeg ?? 0),
      pitchDeg: s.pitchDeg ?? 2.5,
      bankDeg: 0,
    };
    const weather = { ...approachWeather(null, s.conditions ?? DAYLIGHT), wind: { fromDeg: 330, speedKt: 12 } };
    view.setWeather(weather);
    view.render(pose, H * 0.12);
    ctx.clearRect(0, 0, W, H);
    if (weather.rain !== "off") glass.draw(ctx, W, H, H, pose, weather, weather.rain, 1.86);
    return {
      triangles: info.render.triangles,
      calls: info.render.drawCalls ?? info.render.calls ?? 0,
    };
  };
  window.__draw(SHOTS[0].name);
  await new Promise((done) => setTimeout(done, 1500));
  window.__done = true;
}

main().catch((e) => {
  window.__error = String(e?.stack ?? e);
});
