// The view through the windshield, drawn on a 2D canvas from where the
// aircraft is and how it sits (decided 7 Nov 2026, the user: a small window
// to see the fog or the runway on the approach, without great detail).
// No textures or terrain: the sky and the ground, cut by the horizon as the
// aircraft pitches and banks; the runway (45 × 3,000 m) in perspective with
// its threshold, centreline, touchdown zone and aiming point markings; the
// approach lights (a 900 m centreline with a crossbar at 300 m), the green
// threshold lights, the white edge lights, and the PAPI left of the aiming
// point (two white, two red on a 3° path). Fog thins everything out with
// the distance (to 5 % at the visibility; the lights carry half as far
// again, as the RVR is read from them); under a cloud base the sky is
// overcast, and above the base the view goes grey: at the ceiling the
// aircraft is out of the cloud, in the fog under it.
//
// The window shows the ground ahead on the approach, from nearer in, as
// over an airliner's nose (decided 14 Nov 2026, from the design critique:
// with the runway at the middle of the window, at the 200 ft minima the
// glareshield hid the approach lights). The camera sits high enough over
// the glareshield for the runway to show in level flight (noseLine).
//
// Given a sill (sill.ts: the glareshield's edge over the displays), the
// view is what is above it, shaded and edged along it, and the rest of the
// canvas is left clear, as the canvas lies over the top of the displays.
//
// Pure TypeScript: the web draws it every frame (OutsideView.web.tsx), the
// app in a web view (OutsideCanvas.tsx).
import { OUTSIDE as C } from "@/components/flightgame/theme";
import { type RunwayILS } from "@/sim/world/ils";
import { GAME_ILS } from "@/sim/world/runways";

import { shore } from "./lake";
import { sillOutline, type Sill } from "./sill";
import type { Conditions } from "../setup/conditions";
import { blend, skyFor } from "./sky";

export type OutsidePose = {
  taxiSeconds?: number;
  simSeconds?: number; // absent on the animated setup preview
  iasKt?: number;
  northM: number;
  eastM: number;
  heightFt: number; // above the runway
  // The pilots' eyes above the runway, where the aircraft's geometry gives
  // them; without it, EYE_M above heightFt.
  eyeFt?: number;
  headingDeg: number;
  pitchDeg: number;
  bankDeg: number;
};
// The wind, for the 3D view's windsock (surroundings.ts): from, kt.
export type OutsideWeather = Partial<Conditions> & { cloudBaseFt?: number; visibilityM: number; wind?: { fromDeg: number; speedKt: number } };

const D2R = Math.PI / 180;
export const FT = 0.3048;
export const H_FOV_DEG = 50; // across the windshield
// The view's centre below the nose: the aiming point on a 3° path. It sits
// this far below the window's top edge, which is so level with the nose. A
// phone's window (130 pt in portrait) then shows the ground from 15° below
// the horizon on the approach, 11° with that centre at its middle: at
// 200 ft, from 240 m ahead instead of 330 m.
export const LOOK_DOWN_DEG = 5;
// Where the runway is below the nose over an approach: 5.2° to 6.3° on
// the glideslope (pitch 2° to 3°) and at the minima, 6.6° to 8.9° level at
// 3,000 ft (pitch 4.7° to 6.1°, the runway 1.9° to 2.8° below the horizon).
export const RUNWAY_NEAR_DEG = 5;
export const RUNWAY_FAR_DEG = 9;
// Its middle this far down the window, from its top edge to the
// glareshield's level part: a little over half way, as from eyes a little
// lower over the glareshield (a third until 18 Nov 2026, when the user found
// too much ground and too little sky on the glideslope; then a half, and
// the same day "the camera a tiny bit lower": 0.58, the most that still
// shows ten rows of approach lights at the CAT I minima; 0.56 by that rule
// on Gatwick's 26L and its 52 ft TCH, 20 Nov 2026, 0.58 again on Malé's 36,
// 21 Nov).
export const RUNWAY_AT = 0.58;
const EDGE_PT = 4; // the band's ends at least this far inside the window's top and foot
const EYE_M = 4; // the pilots' eyes above heightFt without the aircraft's geometry (estimate)
const NEAR_M = 1;
export const RWY_LEN = 3000;
// Twice a 45 m runway's width, and everything across it with it: the
// markings, the threshold, edge and approach lights, the PAPI's place
// (decided 15 Nov 2026, the user: the runway double the width).
export const WIDE = 2;
export const RWY_HALF = 22.5 * WIDE;
const SEGMENT_M = 100; // the runway drawn in pieces, each fogged by its distance
export const PAPI_A = 300; // along the runway, by the aiming point
const PAPI_DEG = [3.5, 3 + 1 / 6, 2 + 5 / 6, 2.5]; // inner to outer: white above
export const CLOUD_RAGGED_FT = 60; // the cloud thins out over this much above its base

const FOG_STEPS = 12; // shades of fog the runway's pieces are drawn in
const LIGHT_STEPS = 8;
// A light is seen from as far as 5 % of it is left (half as far again as
// the visibility). How bright it is drawn follows the display's scale (its
// gamma) from nothing at that limit: faint but there at the visibility,
// bright at half of it. Drawn in proportion to what is left, a light at the
// visibility was an eighth as bright as one alongside, and could not be
// told from the fog.
const LIGHT_LIMIT = 0.05;
const DISPLAY_GAMMA = 2.2;
const LIMIT_SHOWN = LIGHT_LIMIT ** (1 / DISPLAY_GAMMA);
export const lightShown = (left: number) => Math.max(0, (left ** (1 / DISPLAY_GAMMA) - LIMIT_SHOWN) / (1 - LIMIT_SHOWN));

// The runway's pieces, in metres along it from the threshold (a) and right
// of the centreline (r): the surface in SEGMENT_M lengths, then the
// markings (threshold stripes, touchdown zone bars, the aiming point, the
// centreline's 30 m dashes 20 m apart, clear of the numbers).
type Kind = "runway" | "marking";
export const RUNWAY_QUADS: [a0: number, a1: number, r0: number, r1: number, kind: Kind][] = (() => {
  const q: [number, number, number, number, Kind][] = [];
  // Across the runway, in a 45 m runway's metres.
  const add = (a0: number, a1: number, r0: number, r1: number) => q.push([a0, a1, r0 * WIDE, r1 * WIDE, "marking"]);
  for (let a = 0; a < RWY_LEN; a += SEGMENT_M) q.push([a, a + SEGMENT_M + 0.5, -RWY_HALF, RWY_HALF, "runway"]);
  for (let k = 0; k < 6; k++) {
    const r = 3 + 3.6 * k;
    add(6, 36, r - 0.9, r + 0.9);
    add(6, 36, -r - 0.9, -r + 0.9);
  }
  for (const [a, n] of [
    [150, 3],
    [300, 3],
    [550, 2],
    [700, 2],
    [850, 1],
  ]) {
    for (let k = 0; k < n; k++) {
      const r = 4 + 3 * k;
      add(a, a + 22.5, r, r + 1.8);
      add(a, a + 22.5, -r - 1.8, -r);
    }
  }
  add(400, 460, 6, 12);
  add(400, 460, -12, -6);
  for (let a = 120; a < RWY_LEN - 110; a += 50) add(a, a + 30, -0.45, 0.45);
  return q;
})();

// The lights: the approach lights (a barrette of five every 30 m out to
// 900 m, a crossbar at 300 m), the green threshold lights, the white edge
// lights every 60 m. (The PAPI's colours change: drawScene adds it.)
// Blue: the taxiways' edges (the 3D view's made-up airport only).
export type LightColour = "white" | "green" | "red" | "blue";
export type Light = [a: number, r: number, colour: LightColour];
export const LIGHTS: Light[] = (() => {
  const l: Light[] = [];
  for (let k = 1; k <= 30; k++) for (let r = -2; r <= 2; r++) l.push([-30 * k, r * WIDE, "white"]);
  for (let r = -15; r <= 15; r += 1.5) if (Math.abs(r) > 2.5) l.push([-300, r * WIDE, "white"]);
  for (let r = -RWY_HALF; r <= RWY_HALF + 0.1; r += 3 * WIDE) l.push([0, r, "green"]);
  for (let a = 60; a <= RWY_LEN; a += 60) l.push([a, -RWY_HALF - 1, "white"], [a, RWY_HALF + 1, "white"]);
  return l;
})();

type V3 = { x: number; y: number; z: number }; // the camera's: forward, right, down
type P2 = { x: number; y: number };

const mix = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Clipped to x ≥ NEAR_M (Sutherland–Hodgman), so a polygon reaching behind
// the eye still projects.
function clipNear(pts: V3[]): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ain = a.x >= NEAR_M;
    const bin = b.x >= NEAR_M;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR_M - a.x) / (b.x - a.x);
      out.push({ x: NEAR_M, y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) });
    }
  }
  return out;
}

// The pilots' eyes above the runway, m.
export const eyeHeightM = (pose: OutsidePose) =>
  pose.eyeFt !== undefined ? Math.max(0.5, pose.eyeFt * FT) : Math.max(0, pose.heightFt * FT) + EYE_M;

// How far into the cloud the aircraft is: 0 under its base, 1 through its
// ragged bottom.
export function cloudOf(pose: OutsidePose, weather: OutsideWeather): number {
  const base = weather.cloudBaseFt;
  return base === undefined ? 0 : smoothstep(base, base + CLOUD_RAGGED_FT, pose.heightFt);
}

// The PAPI, left of the runway: each light white seen from above its angle.
export function papiLights(pose: OutsidePose, ils: RunwayILS = GAME_ILS): Light[] {
  const dn = Math.cos(ils.runwayCourseRad);
  const de = Math.sin(ils.runwayCourseRad);
  const eyeH = eyeHeightM(pose);
  return PAPI_DEG.map((deg, i) => {
    const r = -(RWY_HALF + (15 + 9 * i) * WIDE);
    const hd = Math.hypot(ils.thresholdX_m + PAPI_A * dn - r * de - pose.northM, ils.thresholdY_m + PAPI_A * de + r * dn - pose.eastM);
    const elev = Math.atan2(eyeH - 0.5, hd) / D2R;
    return [PAPI_A, r, elev > deg ? "white" : "red"];
  });
}

// The windshield's focal length on a canvas w wide, px.
export const focalOf = (w: number) => w / 2 / Math.tan((H_FOV_DEG / 2) * D2R);

// Where the nose points on the canvas, px from its top, for a window from
// `top` (under the game's bar) down to `bottom` (the glareshield's level
// part, or the canvas's foot). The camera is raised over the glareshield
// until the runway's band over the approach (RUNWAY_NEAR_DEG to
// RUNWAY_FAR_DEG below the nose) has its middle RUNWAY_AT of the way down
// the window, but not so far that its far end goes behind the glareshield,
// nor its near end under the game's bar, which wins (decided 17 Nov 2026,
// the user: level at 3,000 ft the runway could not be seen, "move the
// camera slightly up", portrait and landscape; 18 Nov 2026, the user: on
// the glideslope less ground, more sky, then the camera "a tiny bit lower"
// with a taller window over the phone's displays). In landscape the window
// is 4.6° deep and the horizon of level flight was behind the glareshield:
// the nose is 5° above the window's top, the far end's limit holding it. In
// a phone's portrait window, 21° deep, the nose is 5.6° below its top, so
// on the glideslope the horizon shows almost a third of the way down.
export function noseLine(w: number, top: number, bottom: number): number {
  const f = focalOf(w);
  // How far below the nose's line a direction this far below the nose shows.
  const at = (deg: number) => f * (Math.tan(LOOK_DOWN_DEG * D2R) + Math.tan((deg - LOOK_DOWN_DEG) * D2R));
  const middle = top + RUNWAY_AT * Math.max(0, bottom - top) - at((RUNWAY_NEAR_DEG + RUNWAY_FAR_DEG) / 2);
  const farEnd = bottom - EDGE_PT - at(RUNWAY_FAR_DEG);
  const nearEnd = top + EDGE_PT - at(RUNWAY_NEAR_DEG);
  return Math.max(Math.min(middle, farEnd), nearEnd);
}

// The windshield's camera on a canvas w wide, the nose pointing at `nose`
// (noseLine): the focal length and the view's centre, px; a point (m
// north, east, up) in the camera's axes (x ahead, y right, z down;
// heading, pitch and bank in turn, then the look down), and on the
// canvas. The 3D windshield (three/camera.ts) is set up to agree with it.
export function projector(w: number, nose: number, pose: OutsidePose) {
  const f = focalOf(w);
  const cx = w / 2;
  const cy = nose + f * Math.tan(LOOK_DOWN_DEG * D2R);
  const [sps, cps] = [Math.sin(pose.headingDeg * D2R), Math.cos(pose.headingDeg * D2R)];
  const [sth, cth] = [Math.sin(pose.pitchDeg * D2R), Math.cos(pose.pitchDeg * D2R)];
  const [sph, cph] = [Math.sin(pose.bankDeg * D2R), Math.cos(pose.bankDeg * D2R)];
  const [sdl, cdl] = [Math.sin(LOOK_DOWN_DEG * D2R), Math.cos(LOOK_DOWN_DEG * D2R)];
  const eyeH = eyeHeightM(pose);
  const cam = (n: number, e: number, up: number): V3 => {
    const dn = n - pose.northM;
    const de = e - pose.eastM;
    const dd = eyeH - up;
    const x1 = cps * dn + sps * de;
    const y1 = -sps * dn + cps * de;
    const x2 = cth * x1 - sth * dd;
    const z2 = sth * x1 + cth * dd;
    const y3 = cph * y1 + sph * z2;
    const z3 = -sph * y1 + cph * z2;
    return { x: cdl * x2 + sdl * z3, y: y3, z: -sdl * x2 + cdl * z3 };
  };
  const proj = (v: V3): P2 => ({ x: cx + (f * v.y) / v.x, y: cy + (f * v.z) / v.x });
  return { f, cx, cy, eyeH, cam, proj };
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pose: OutsidePose,
  weather: OutsideWeather,
  nose = 0, // where the nose points, px from the top (noseLine)
  sill?: Sill, // the glareshield's edge: the view is what is above it
  ils: RunwayILS = GAME_ILS
) {
  if (!sill) {
    paintScene(ctx, w, h, pose, weather, nose, ils);
    return;
  }
  const edge = sillOutline(w, sill);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  clipAbove(ctx, w, edge);
  paintScene(ctx, w, h, pose, weather, nose, ils);
  ctx.restore();
  drawSillEdge(ctx, w, sill);
}

// The view's part of the canvas: above the glareshield's edge.
function clipAbove(ctx: CanvasRenderingContext2D, w: number, edge: [number, number][]) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  traceRounded(ctx, [...edge].reverse(), true);
  ctx.closePath();
  ctx.clip();
}

// The glareshield's shade on the foot of the view, then its edge, on a
// canvas the view is under (or already on).
export function drawSillEdge(ctx: CanvasRenderingContext2D, w: number, sill: Sill) {
  const edge = sillOutline(w, sill);
  const along = () => {
    ctx.beginPath();
    traceRounded(ctx, edge);
  };
  ctx.save();
  clipAbove(ctx, w, edge);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0, 0, 0, 0.12)";
  for (const width of [18, 10]) {
    ctx.lineWidth = width;
    along();
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineJoin = "round";
  ctx.strokeStyle = C.frame;
  ctx.lineWidth = 2;
  along();
  ctx.stroke();
}

// The view's part of the canvas as a polygon (the edge's rounded bends in
// short steps, as traceRounded draws them): for a CSS clip-path.
export function viewOutline(w: number, sill: Sill): [number, number][] {
  const edge = sillOutline(w, sill);
  const pts: [number, number][] = [];
  edge.forEach(([x, y], i) => {
    if (i === 0 || i === edge.length - 1) {
      pts.push([x, y]);
      return;
    }
    const [px, py] = edge[i - 1];
    const [nx, ny] = edge[i + 1];
    const l1 = Math.hypot(px - x, py - y);
    const l2 = Math.hypot(nx - x, ny - y);
    const r = Math.min(SILL_CORNER_R, l1 / 2, l2 / 2);
    const u1 = [(px - x) / l1, (py - y) / l1];
    const u2 = [(nx - x) / l2, (ny - y) / l2];
    const theta = Math.acos(clamp(u1[0] * u2[0] + u1[1] * u2[1], -1, 1));
    // A joint in the sides' curve (short steps, barely turning) as it is.
    if (r < 1.5 || theta > Math.PI - 1e-3) {
      pts.push([x, y]);
      return;
    }
    const t = r / Math.tan(theta / 2);
    const bx = u1[0] + u2[0];
    const by = u1[1] + u2[1];
    const bl = Math.hypot(bx, by);
    const d = r / Math.sin(theta / 2);
    const [ox, oy] = [x + (bx / bl) * d, y + (by / bl) * d];
    const a0 = Math.atan2(y + u1[1] * t - oy, x + u1[0] * t - ox);
    let a1 = Math.atan2(y + u2[1] * t - oy, x + u2[0] * t - ox);
    if (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
    if (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
    for (let k = 0; k <= 8; k++) {
      const a = a0 + ((a1 - a0) * k) / 8;
      pts.push([ox + r * Math.cos(a), oy + r * Math.sin(a)]);
    }
  });
  return [[0, 0], [w, 0], ...pts.reverse()];
}

// The glareshield edge's bends are rounded (decided 15 Nov 2026, the user:
// the corners over the PFD rounded), each by up to this radius; the sides'
// curve (sill.ts) needs none.
export const SILL_CORNER_R = 16;

// The edge's corners as a path, each bend rounded (an arc tangent to both
// sides, no larger than half the shorter side); `join`: continue the path
// already begun instead of starting one.
function traceRounded(ctx: CanvasRenderingContext2D, pts: [number, number][], join = false) {
  pts.forEach(([x, y], i) => {
    if (i === 0) {
      if (join) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    } else if (i === pts.length - 1) {
      ctx.lineTo(x, y);
    } else {
      const [px, py] = pts[i - 1];
      const [nx, ny] = pts[i + 1];
      const r = Math.min(SILL_CORNER_R, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
      ctx.arcTo(x, y, nx, ny, r);
    }
  });
}

// The scene on the whole canvas, the nose pointing at `nose`: the view's
// centre, 5° below the nose, is under it.
function paintScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pose: OutsidePose,
  weather: OutsideWeather,
  nose: number,
  ils: RunwayILS
) {
  const vis = Math.max(50, weather.visibilityM);
  const inCloud = cloudOf(pose, weather);
  const light = skyFor(weather);
  const { overcast, horizon: horizonColour } = light;
  const dim = light.night ? 0.8 : weather.timeOfDay === "dusk" ? 0.54 : weather.timeOfDay === "dawn" ? 0.32 : light.wet ? 0.18 : 0;
  const shade = (c: string) => blend(c, "#0a1428", dim);
  if (inCloud >= 1) {
    ctx.fillStyle = light.cloud;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  // ---- The camera ----
  const { f, cx, cy, eyeH, cam, proj } = projector(w, nose, pose);
  const [sps, cps] = [Math.sin(pose.headingDeg * D2R), Math.cos(pose.headingDeg * D2R)];
  const [sth, cth] = [Math.sin(pose.pitchDeg * D2R), Math.cos(pose.pitchDeg * D2R)];
  const [sph, cph] = [Math.sin(pose.bankDeg * D2R), Math.cos(pose.bankDeg * D2R)];
  const [sdl, cdl] = [Math.sin(LOOK_DOWN_DEG * D2R), Math.cos(LOOK_DOWN_DEG * D2R)];
  // A screen point's line of sight: how far away it meets the ground, m
  // (Infinity at or above the horizon).
  const groundDistance = (sx: number, sy: number): number => {
    // Camera ray → body → world (the rotations undone in turn).
    const rx = 1;
    const ry = (sx - cx) / f;
    const rz = (sy - cy) / f;
    const x2 = cdl * rx - sdl * rz;
    const z3 = sdl * rx + cdl * rz;
    const y1 = cph * ry - sph * z3;
    const z2 = sph * ry + cph * z3;
    const x1 = cth * x2 + sth * z2;
    const down = -sth * x2 + cth * z2;
    if (down <= 1e-6) return Infinity;
    const t = eyeH / down;
    return t * Math.hypot(x1, y1);
  };
  const fogOf = (d: number) => Math.exp((-3 * d) / vis); // what is left of a thing at d

  // ---- Sky and ground, cut by the horizon ----
  const far = 1e7;
  const h1 = proj(cam(pose.northM + far * Math.cos((pose.headingDeg - 40) * D2R), pose.eastM + far * Math.sin((pose.headingDeg - 40) * D2R), 0));
  const h2 = proj(cam(pose.northM + far * Math.cos((pose.headingDeg + 40) * D2R), pose.eastM + far * Math.sin((pose.headingDeg + 40) * D2R), 0));
  let nx = -(h2.y - h1.y);
  let ny = h2.x - h1.x;
  const nl = Math.hypot(nx, ny) || 1;
  nx /= nl;
  ny /= nl;
  // The ground side: where a point just below the eye, ahead, shows.
  const below = cam(pose.northM + 50 * cps, pose.eastM + 50 * sps, eyeH - 30);
  const gp = below.x > 0 ? proj(below) : { x: cx, y: h * 10 };
  if ((gp.x - h1.x) * nx + (gp.y - h1.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const side = (p: P2) => (p.x - h1.x) * nx + (p.y - h1.y) * ny; // > 0: ground
  const corners: P2[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const reach = Math.max(1, ...corners.map((p) => Math.abs(side(p))));
  // The horizon point nearest the view's centre, and gradients across it.
  const hc = { x: cx - side({ x: cx, y: cy }) * nx, y: cy - side({ x: cx, y: cy }) * ny };

  const sky = ctx.createLinearGradient(hc.x, hc.y, hc.x - nx * reach, hc.y - ny * reach);
  sky.addColorStop(0, horizonColour);
  sky.addColorStop(overcast ? 0.25 : 0.6, light.mid);
  sky.addColorStop(1, light.top);
  // The sky over the whole canvas, then the ground over it, cut along the
  // horizon: painted as two shapes meeting there, the edge they share was
  // anti-aliased twice and showed as a thin line across the view.
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const ground: P2[] = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) ground.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      ground.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
  }
  if (ground.length >= 3) {
    const g = ctx.createLinearGradient(hc.x, hc.y, hc.x + nx * reach, hc.y + ny * reach);
    for (const t of [0, 0.01, 0.03, 0.07, 0.15, 0.3, 0.6, 1]) {
      const d = groundDistance(hc.x + nx * reach * t + 0.001, hc.y + ny * reach * t + 0.001);
      g.addColorStop(t, mix(shade(C.ground), horizonColour, 1 - fogOf(Number.isFinite(d) ? d : 1e9)));
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ground.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }

  // ---- The runway and its markings ----
  const c = ils.runwayCourseRad;
  const dn = Math.cos(c);
  const de = Math.sin(c);
  // Along the runway from the threshold (a, m) and right of its centreline
  // (r, m), up u: a point in the camera.
  const at = (a: number, r: number, u = 0) =>
    cam(ils.thresholdX_m + a * dn - r * de, ils.thresholdY_m + a * de + r * dn, u);
  const eye = { n: pose.northM, e: pose.eastM };
  const distTo = (a: number, r: number) =>
    Math.hypot(ils.thresholdX_m + a * dn - r * de - eye.n, ils.thresholdY_m + a * de + r * dn - eye.e, eyeH);
  // Same shoreline in the canvas fallback. At grazing angles even a
  // simple gradient picks up the sky, fading back into the fog.
  const lake = clipNear(shore.map(([a, r]) => at(a, r)));
  if (lake.length >= 3) {
    const water = ctx.createLinearGradient(hc.x, hc.y, hc.x + nx * reach, hc.y + ny * reach);
    for (const t of [0, 0.02, 0.06, 0.15, 0.32, 0.6, 1]) {
      const d = groundDistance(hc.x + nx * reach * t, hc.y + ny * reach * t);
      const reflection = Math.pow(1 - Math.min(1, eyeH / Math.max(d, 1)), 5);
      const colour = blend(shade("#235766"), horizonColour, 0.78 * reflection);
      water.addColorStop(t, mix(colour, horizonColour, 1 - fogOf(d)));
    }
    ctx.fillStyle = water;
    ctx.beginPath();
    lake.map(proj).forEach(({ x, y }, i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fill();
  }
  // Each piece fogged by its distance, in FOG_STEPS shades, and drawn with
  // the others of its shade in one fill (a few fills a frame, not a hundred).
  const shades = (colour: string) => Array.from({ length: FOG_STEPS + 1 }, (_, i) => mix(colour, horizonColour, i / FOG_STEPS));
  const fills: Record<Kind, string[]> = { runway: shades(shade(light.wet ? "#293442" : C.runway)), marking: shades(shade(C.marking)) };
  const groups: Record<Kind, P2[][][]> = { runway: [], marking: [] };
  for (const [a0, a1, r0, r1, kind] of RUNWAY_QUADS) {
    const left = fogOf(distTo((a0 + a1) / 2, (r0 + r1) / 2));
    if (left < 0.01) continue;
    const pts = clipNear([at(a0, r0), at(a1, r0), at(a1, r1), at(a0, r1)]);
    if (pts.length < 3) continue;
    const scr = pts.map(proj);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const q of scr) {
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
    if (x1 < 0 || x0 > w || y1 < 0 || y0 > h || (x1 - x0) * (y1 - y0) < 0.15) continue;
    const shade = Math.round((1 - left) * FOG_STEPS);
    (groups[kind][shade] ??= []).push(scr);
  }
  for (const kind of ["runway", "marking"] as Kind[]) {
    groups[kind].forEach((polys, shade) => {
      if (!polys) return;
      ctx.fillStyle = fills[kind][shade];
      ctx.beginPath();
      for (const scr of polys) {
        scr.forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
        ctx.closePath();
      }
      ctx.fill();
    });
  }

  // ---- Lights ----
  const papi = papiLights(pose, ils);
  // By day the lights are small points; they glow in fog and under a low
  // cloud, where they are what the pilot sees first. Squares a few pixels
  // across, batched by colour and brightness.
  const glow = light.glow;
  const dots: Record<LightColour, number[][]> = { white: [], green: [], red: [], blue: [] }; // [x, y, rad] by brightness
  for (const [a, r, colour] of [...LIGHTS, ...papi]) {
    const v = at(a, r, 0.4);
    if (v.x < NEAR_M) continue;
    const p = proj(v);
    if (p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10) continue;
    const d = distTo(a, r);
    const level = Math.min(LIGHT_STEPS, Math.round(lightShown(Math.exp((-3 * d) / (1.5 * vis))) * LIGHT_STEPS));
    if (level === 0) continue;
    (dots[colour][level] ??= []).push(p.x, p.y, clamp((f * 0.22) / d, 0.5, 2.2));
  }
  const lightFill: Record<LightColour, string> = { white: C.lightWhite, green: C.lightGreen, red: C.lightRed, blue: C.lightBlue };
  for (const colour of ["white", "green", "red", "blue"] as LightColour[]) {
    ctx.fillStyle = lightFill[colour];
    dots[colour].forEach((xs, level) => {
      if (!xs) return;
      const shown = level / LIGHT_STEPS;
      for (const [scale, alpha] of glow > 0 ? [[3, shown * glow], [1, shown]] : [[1, shown * 0.75]]) {
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let i = 0; i < xs.length; i += 3) {
          const s = xs[i + 2] * scale;
          ctx.rect(xs[i] - s, xs[i + 1] - s, 2 * s, 2 * s);
        }
        ctx.fill();
      }
    });
  }
  ctx.globalAlpha = 1;

  // ---- The cloud's base, ragged: the view goes grey through it ----
  if (inCloud > 0) {
    ctx.globalAlpha = inCloud;
    ctx.fillStyle = light.cloud;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}
