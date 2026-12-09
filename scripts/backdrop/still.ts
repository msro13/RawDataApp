// The picture behind Home, drawn in a browser by render.mjs: the 3D
// windshield's view (components/flightgame/outside/three) with its `still`
// airport, in more detail than the game's (9 Dec 2026, the user, on a
// screenshot of Home). Its framing: short final, the runway on the right
// and the terminal, the tower and the aircraft at the stands on the left,
// the horizon a fifth of the way down (Home's sheet covers the lower part).
import { Windshield3D } from "@/components/flightgame/outside/three/Windshield3D";
import { GAME_ILS } from "@/sim/world/runways";

// The framing (frame.json): the picture's size in px (an iPhone Pro Max's
// screen, as before); the lens, times the windshield's (a canvas this much
// wider, cut to its middle); the eye's place, metres along the runway from
// its threshold and right of its centreline, feet above it; the heading
// from the runway's course (negative: toward the terminal's side), the
// pitch; the nose's line, as a part of the way down the picture.
import FRAME from "./frame.json";

declare global {
  interface Window {
    __done?: boolean;
    __error?: string;
  }
}

async function main() {
  const f = FRAME;
  const wide = Math.round(f.width * f.lens);
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = f.height;
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", width: `${wide}px`, height: `${f.height}px` });
  document.body.appendChild(canvas);
  const ils = GAME_ILS;
  const c = ils.runwayCourseRad;
  const pose = {
    northM: ils.thresholdX_m + f.alongM * Math.cos(c) - f.rightM * Math.sin(c),
    eastM: ils.thresholdY_m + f.alongM * Math.sin(c) + f.rightM * Math.cos(c),
    heightFt: f.heightFt,
    headingDeg: (c * 180) / Math.PI + f.headingDeg,
    pitchDeg: f.pitchDeg,
    bankDeg: 0,
  };
  const view = await Windshield3D.create(canvas, { forceWebGL: true, still: true });
  view.setSize(wide, f.height, 1);
  view.setWeather({ visibilityM: 10_000, wind: { fromDeg: 330, speedKt: 12 } });
  view.render(pose, f.height * f.noseAt);
  // Once more, after the textures have reached the GPU.
  await new Promise((done) => setTimeout(done, 1500));
  view.render(pose, f.height * f.noseAt);
  window.__done = true;
}

main().catch((e) => {
  window.__error = String(e);
});
