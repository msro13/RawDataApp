// What the landing's replay shows at any moment, worked out with no
// renderer: the aircraft and the personal best between their recorded
// frames, the tyres' smoke or the spray, and the camera. Two renderers draw
// it, each in its windshield's own scenery (27 Dec 2026, the user: "the
// scenery on the replays to be the same as on the windshield"): Unity's on
// an iPhone (outside/unity/UnityReplay.tsx, Replay.cs) and Three.js's
// elsewhere (outside/three/Replay3D.ts).
//
// In the films' frame (SCENERY_ILS): metres from the threshold, x east, y up,
// z north, as Unity has it; Three.js's z is the other way (camera.ts).
import type { GameAircraft } from "@/components/aircraft/choice";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";
import { SCENERY_ILS } from "@/sim/world/runways";

import { WIPERS } from "../outside/rain";
import type { OutsideWeather } from "../outside/scene";
import { frameAt, orbit, runwayShot, shotAt, startOf, touchdowns, zoomFov, type CameraMode, type Look } from "./shot";

const D2R = Math.PI / 180;
export type Point = { x: number; y: number; z: number };
// A soft round cloud facing the camera, w across and h high.
export type Smoke = Point & { w: number; h: number; opacity: number };
export type FilmCamera = { eye: Point; at: Point; vFovDeg: number };

// Both visuals follow the same recorded A320 flight. Frame the longer body
// and wider wings at their own scale, with smoke at the actual bogies.
type Model = {
  shadow: number; // m, the square its shadow is painted in
  scale: number;
  middle: number;
  halfTrack: number;
};
const MAIN = A320CEO_CFM56.landingGear!.main;
export const FILM_MODELS: Record<GameAircraft, Model> = {
  A320: { shadow: 46, scale: 0.92, middle: 2.58, halfTrack: MAIN.halfTrackM },
  A350: { shadow: 76, scale: 1.55, middle: 3.37, halfTrack: 4.65 },
};
const PUFFS = 9; // a wheel pair
const PUFF_STEP_M = 1.3;
const PUFF_S = 1.8;
const SPRAY = 24;
export const MAX_SMOKE = 96;
export const SMOKE = "#dfe3e6"; // the spray takes the horizon's colour

export const pointOf = (f: Pick<ReplayFrame, "n" | "e" | "h">): Point => ({
  x: f.e - SCENERY_ILS.thresholdY_m,
  y: f.h,
  z: f.n - SCENERY_ILS.thresholdX_m,
});

// The fans' turns a second: slower than the LEAP's (some 12 at idle), which
// a screen's 60 frames a second would show turning backwards; still twice
// as fast at full reverse as at idle.
const FAN = { idle: A320CEO_CFM56.n1Idle, base: 0.35, perN1: 1.2 };
const fanRate = (n1: number) => FAN.base + FAN.perN1 * (Number.isFinite(n1) ? n1 : FAN.idle);

// The fans' turns since the track's start, at its moment t: what the rate
// adds up to, so that it plays again the same from anywhere.
export function fanSpin({ frames }: { frames: readonly ReplayFrame[] }): (t: number) => number {
  const turns = [0];
  for (let i = 1; i < frames.length; i++) turns.push(turns[i - 1] + ((frames[i].t - frames[i - 1].t) * (fanRate(frames[i].n1) + fanRate(frames[i - 1].n1))) / 2);
  return (t) => {
    if (!frames.length) return 0;
    if (t <= frames[0].t) return (t - frames[0].t) * fanRate(frames[0].n1);
    let i = 0;
    while (i + 1 < frames.length && frames[i + 1].t < t) i++;
    return turns[i] + (t - frames[i].t) * fanRate(frames[i].n1);
  };
}

type Puff = { t: number; from: Point; spread: Point; size: number };

export class Film {
  readonly model: Model;
  readonly turns: (t: number) => number;
  private puffs: Puff[] = [];
  private wetness: number;
  private touchdown: Point;

  constructor(readonly track: ReplayTrack, aircraft: GameAircraft, weather: OutsideWeather) {
    this.model = FILM_MODELS[aircraft];
    this.turns = fanSpin(track);
    this.wetness = weather.rain && weather.rain !== "off" ? WIPERS[weather.rain].density : 0;
    // Time zero is the first contact, including replays with a bounce or crash.
    this.touchdown = { ...pointOf(frameAt(track, 0)), y: 0 };
    if (this.wetness) return;
    for (const f of touchdowns(track)) {
      const h = f.hdg * D2R;
      const wheels = pointOf({ ...f, h: 0.3 });
      for (const s of [-1, 1]) {
        for (let k = 0; k < PUFFS; k++) {
          // Along the first metres the wheels spin up in.
          const fwd = -MAIN.aftM + k * PUFF_STEP_M;
          const right = s * this.model.halfTrack;
          this.puffs.push({
            t: f.t + (k * PUFF_STEP_M) / 68,
            from: { x: wheels.x + Math.sin(h) * fwd + Math.cos(h) * right, y: wheels.y, z: wheels.z + Math.cos(h) * fwd - Math.sin(h) * right },
            spread: { x: s * 0.5, y: 0.5 + 0.2 * ((k * 5) % 4), z: -0.5 * (((k * 7) % 5) - 2) },
            size: 2.4 + 0.7 * ((k * 7) % 4),
          });
        }
      }
    }
  }

  // The tyres' smoke at t; in the wet, the spray that trails them.
  smoke(t: number): Smoke[] {
    const out: Smoke[] = [];
    for (const p of this.puffs) {
      const age = t - p.t;
      if (age <= 0 || age >= PUFF_S) continue;
      const size = 1.6 + p.size * Math.sqrt(age);
      out.push({
        x: p.from.x + p.spread.x * age, y: p.from.y + p.spread.y * age, z: p.from.z + p.spread.z * age,
        w: size, h: size, opacity: 0.42 * (1 - age / PUFF_S) ** 1.5,
      });
    }
    // Throughout the roll. Sample earlier frames so the trails also follow
    // turns, bounces and seeks.
    if (this.wetness) for (let i = 0; i < SPRAY; i += 2) {
      const age = ((t * 1.7 + i / SPRAY) % 1 + 1) % 1;
      const old = frameAt(this.track, t - age * 0.58);
      if (!old.wheels || old.gear <= 0.9 || old.kt <= 12) continue;
      const h = old.hdg * D2R;
      const speed = Math.min(1, old.kt / 130);
      const from = pointOf(old);
      for (const s of [-1, 1]) {
        const side = s * (MAIN.halfTrackM + age * 1.7);
        out.push({
          x: from.x + side * Math.cos(h) - MAIN.aftM * Math.sin(h),
          y: 0.25 + age * 1.3 * speed,
          z: from.z - side * Math.sin(h) - MAIN.aftM * Math.cos(h),
          w: 4 + 10 * age, h: 1.5 + 6 * age * speed,
          opacity: 0.6 * this.wetness * speed * (1 - age) ** 1.6,
        });
      }
    }
    return out.slice(0, MAX_SMOKE);
  }

  // The camera round the aircraft at f, swung by the pilot's look, for a
  // picture `aspect` as wide as it is high.
  camera(f: ReplayFrame, look: Look, aspect: number, mode: CameraMode): FilmCamera {
    const fixed = mode === "runway";
    const s = fixed
      ? runwayShot(f, aspect, this.model.scale)
      : orbit(shotAt(f, aspect, startOf(this.track), this.model.scale), look);
    const sin = Math.sin(SCENERY_ILS.runwayCourseRad);
    const cos = Math.cos(SCENERY_ILS.runwayCourseRad);
    const o = pointOf(f);
    const at = { x: o.x - this.model.middle * sin, y: s.lookUp, z: o.z - this.model.middle * cos };
    const origin = fixed ? this.touchdown : at;
    return {
      at,
      eye: { x: origin.x + s.along * sin + s.right * cos, y: s.up, z: origin.z + s.along * cos - s.right * sin },
      vFovDeg: zoomFov(s.vFovDeg, look.zoom),
    };
  }

  // The airport's traffic goes on from where the pilot saw it.
  taxiSeconds(t: number): number {
    const at = this.track.taxiSecondsAtTouchdown;
    return at === undefined ? 0 : at + t;
  }
}

// The personal best at t, null before its film starts or once it is over.
export function ghostAt(track: ReplayTrack, t: number): ReplayFrame | null {
  return t >= startOf(track) && t <= track.frames[track.frames.length - 1].t ? frameAt(track, t) : null;
}
