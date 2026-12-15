// The web windshield's views along the final, drawn in a browser by
// preview.mjs, to see the scenery round short final without the app (the
// Unity windshield's own are Editor/WindshieldPreview.cs's, on a desktop
// Unity). Each shot: metres along the runway from its threshold (negative
// before it) and right of its centreline, feet above it, the heading from
// the runway's course, the pitch; on the 3° path unless its height is given.
import { Windshield3D } from "@/components/flightgame/outside/three/Windshield3D";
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
};

// The glide path's height (3°, aiming 300 m past the threshold, the eye
// 56 ft over the wheels' path at the threshold), ft.
const onPath = (along: number) => ((-along + 300) * Math.tan((3 * Math.PI) / 180)) / 0.3048 + 6;

export const SHOTS: Shot[] = [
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
  view.setWeather({ visibilityM: 10_000, wind: { fromDeg: 330, speedKt: 12 } });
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
      northM: ils.thresholdX_m + s.alongM * Math.cos(c) - right * Math.sin(c),
      eastM: ils.thresholdY_m + s.alongM * Math.sin(c) + right * Math.cos(c),
      heightFt: s.heightFt ?? onPath(s.alongM),
      headingDeg: (c * 180) / Math.PI + (s.headingDeg ?? 0),
      pitchDeg: s.pitchDeg ?? 2.5,
      bankDeg: 0,
    };
    view.render(pose, H * 0.12);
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
