// The replay's film: the aircraft at any moment between its recorded frames
// (sim/game/replay.ts), and the camera that goes along with it. The camera
// starts behind on the right, low over the grass, as the aircraft passes
// over the threshold, and comes abeam by the touchdown, so the flare is seen against the runway ahead and the wheels
// meet it from the side; then a little ahead, for the nose coming down, the
// spoilers and the reversers, staying there to the report. It keeps its distance, so the aircraft fills
// the same part of a phone's portrait and of a wide window. On the right:
// the sun's side, the terminal behind. Pure, tested.
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const startOf = (track: ReplayTrack) => track.frames[0].t;
export const endOf = (track: ReplayTrack) => track.frames[track.frames.length - 1].t;

export function frameAt({ frames }: ReplayTrack, t: number): ReplayFrame {
  const last = frames[frames.length - 1];
  if (t <= frames[0].t) return frames[0];
  if (t >= last.t) return last;
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const k = (t - a.t) / (b.t - a.t);
  const on = (key: Exclude<keyof ReplayFrame, "wheels">) => lerp(a[key], b[key], k);
  return {
    t,
    n: on("n"),
    e: on("e"),
    h: on("h"),
    hdg: a.hdg + wrap180(b.hdg - a.hdg) * k,
    pitch: on("pitch"),
    bank: on("bank"),
    strut: on("strut"),
    gear: on("gear"),
    conf: on("conf"),
    spoilers: on("spoilers"),
    rev: on("rev"),
    n1: on("n1"),
    wheels: a.wheels,
    raFt: Math.round(on("raFt")),
    kt: Math.round(on("kt")),
    fpm: Math.round(on("fpm")),
  };
}

// When the wheels touched, each time (a bounce touches again).
export function touchdowns({ frames }: ReplayTrack): ReplayFrame[] {
  return frames.filter((f, i) => i > 0 && f.wheels && !frames[i - 1].wheels);
}

export type Shot = {
  // The camera from the aircraft: m along the runway's course, right of it,
  // and over the ground.
  along: number;
  right: number;
  up: number;
  lookUp: number; // m over the ground, what it looks at above the aircraft's place
  vFovDeg: number;
};

const D2R = Math.PI / 180;
const FRAMED_M = 53; // what the window is as wide as, at the aircraft (it is 44.5 m long)
const H_FOV_MAX = 46;
const V_FOV_MAX = 62;

// start: the film's first moment (startOf), from which the camera swings
// round from behind (13 Dec 2026: the film starts over the threshold).
export function shotAt(f: ReplayFrame, aspect: number, start = -6): Shot {
  // As wide a lens as fits both ways: a phone's portrait is held to its
  // height, a wide window to its width.
  const tanH = Math.min(Math.tan((H_FOV_MAX / 2) * D2R), Math.tan((V_FOV_MAX / 2) * D2R) * aspect);
  // A wide window (a phone's landscape) has the figures and the buttons
  // along its foot: further off, and looking lower, the wheels stay over them.
  const wide = smooth(1.5, 2, aspect);
  const dist = (FRAMED_M + 14 * wide) / 2 / tanH;
  // Where it stands round the aircraft, ° from the course: behind at the
  // film's start, abeam by the touchdown, then ahead for the roll.
  const az = 152 - 54 * smooth(Math.min(start, -1), 0.3, f.t) - 34 * smooth(0.3, 4, f.t);
  return {
    along: dist * Math.cos(az * D2R),
    right: dist * Math.sin(az * D2R),
    // Higher in a tall window, which has the runway to show under it.
    up: 4 + 5 * smooth(1.2, 0.6, aspect) + 0.55 * f.h,
    lookUp: f.h + 1 - 3.2 * wide,
    vFovDeg: (2 * Math.atan(tanH / aspect)) / D2R,
  };
}

// The pilot's own look round (14 Dec 2026, the user: a finger dragged over
// the replay turns the camera): the film's shot swung round the aircraft by
// yawDeg (+ to the right of where it stood, seen from above clockwise) and
// raised by pitchDeg, at the same distance; never below MIN_EYE_M over the
// ground, nor past ELEV_MAX_DEG overhead. And zoomed by two fingers (15 Dec
// 2026, the user: "zoom in with 2 fingers"): the aircraft zoom times its
// size on the screen, the camera coming in along its line, but never nearer
// than NEAREST_M to the point it looks at (outside the wings and the tail),
// the lens narrowing for the rest.
export type Look = { yawDeg: number; pitchDeg: number; zoom: number };
export const NO_LOOK: Look = { yawDeg: 0, pitchDeg: 0, zoom: 1 };

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 6;
export const NEAREST_M = 26; // the aircraft's middle to its tail, 22 m, and a margin

const MIN_EYE_M = 1.5;
const ELEV_MAX_DEG = 80;
// How far a drag turns it: ° a point (a screen's width, about half a turn).
export const LOOK_DEG_PER_PX = 0.4;
// The pitch the pilot can add, so that a long drag up or down is not
// stored past where the clamp holds the camera.
export const LOOK_PITCH_MIN = -60;
export const LOOK_PITCH_MAX = 80;

export function orbit(s: Shot, look: Look): Shot {
  if (look.yawDeg === 0 && look.pitchDeg === 0 && look.zoom === 1) return s;
  const flat = Math.hypot(s.along, s.right);
  const rise = s.up - s.lookUp;
  const far = Math.hypot(flat, rise);
  // Where the zoom would bring the eye, and where it may come.
  const wanted = far / look.zoom;
  const r = Math.max(wanted, Math.min(far, NEAREST_M));
  const az = Math.atan2(s.right, s.along) + look.yawDeg * D2R;
  // Low enough that the eye stays over the ground; the aircraft's own
  // height can put that above the horizontal.
  const lowest = Math.asin(Math.max(-1, Math.min(1, (MIN_EYE_M - s.lookUp) / r)));
  const elev = Math.min(ELEV_MAX_DEG * D2R, Math.max(lowest, Math.atan2(rise, flat) + look.pitchDeg * D2R));
  const h = r * Math.cos(elev);
  return {
    ...s,
    along: h * Math.cos(az),
    right: h * Math.sin(az),
    up: s.lookUp + r * Math.sin(elev),
    vFovDeg: r > wanted ? (2 * Math.atan(Math.tan((s.vFovDeg / 2) * D2R) * (wanted / r))) / D2R : s.vFovDeg,
  };
}

// Back toward the film's shot (a double tap): k of the way this frame, the
// yaw the short way round, the zoom by its ratio.
export function easeLook(look: Look, k: number): Look {
  const yaw = wrap180(look.yawDeg);
  const out = { yawDeg: yaw * (1 - k), pitchDeg: look.pitchDeg * (1 - k), zoom: look.zoom ** (1 - k) };
  return Math.abs(out.yawDeg) < 0.05 && Math.abs(out.pitchDeg) < 0.05 && Math.abs(Math.log(out.zoom)) < 0.002 ? NO_LOOK : out;
}

// Two fingers spread to `ratio` times as far apart as they were (or the
// web's scroll wheel): the aircraft as much larger, within ZOOM_MIN and
// ZOOM_MAX.
export function pinchLook(look: Look, ratio: number): Look {
  if (!(ratio > 0) || !Number.isFinite(ratio)) return look;
  return { ...look, zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, look.zoom * ratio)) };
}

// A drag of dx, dy points (right and down +): the scene turns with the
// finger, as if held, its near side following it (dragged right, the camera
// goes round toward the tail when abeam); dragged down, it is seen from
// higher.
export function dragLook(look: Look, dx: number, dy: number): Look {
  return {
    ...look,
    yawDeg: wrap180(look.yawDeg + dx * LOOK_DEG_PER_PX),
    pitchDeg: Math.min(LOOK_PITCH_MAX, Math.max(LOOK_PITCH_MIN, look.pitchDeg + dy * LOOK_DEG_PER_PX)),
  };
}
