// The replay's moment for Unity (Replay.cs's F, whose order this is): the
// film (replay/film.ts) in numbers, on every frame.
import type { GameLivery } from "@/components/aircraft/choice";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";

import { ghostAt, pointOf, SMOKE, type Film, type Point } from "../../replay/film";
import { frameAt, type CameraMode, type Look } from "../../replay/shot";
import type { OutsideWeather } from "../scene";
import { skyFor } from "../sky";
import { unityTraffic } from "../taxi";

const D = 180 / Math.PI;
const point = ({ x, y, z }: Point) => [x, y, z].map((v) => v.toFixed(3));
const attitude = (f: ReplayFrame) => [f.hdg, f.pitch, f.bank].map((v) => v.toFixed(3));
const NO_GHOST = Array<string>(7).fill("0");

// What starts one: the aircraft's livery and the smoke's colour, 1 when it
// takes the light. The spray is the horizon's own colour.
export function replayCsv(livery: GameLivery, weather: OutsideWeather): string {
  const wet = !!weather.rain && weather.rain !== "off";
  return [livery, parseInt((wet ? skyFor(weather).horizon : SMOKE).slice(1), 16), wet ? 0 : 1].join(",");
}

export function filmCsv(film: Film, t: number, look: Look, aspect: number, mode: CameraMode, ghost: ReplayTrack | null): { csv: string; frame: ReplayFrame } {
  const f = frameAt(film.track, t);
  const { eye, at, vFovDeg } = film.camera(f, look, aspect, mode);
  const best = ghost && ghostAt(ghost, t);
  const taxi = film.taxiSeconds(t);
  const traffic = unityTraffic.map((route) => route.at(taxi));
  const smoke = film.smoke(t);
  const csv = [
    ...point(eye), ...point(at), vFovDeg.toFixed(3),
    ...point(pointOf(f)), ...attitude(f),
    f.strut.toFixed(3), f.gear.toFixed(2), f.conf.toFixed(3), f.spoilers.toFixed(3), f.rev.toFixed(3), (((film.turns(t) % 1) + 1) % 1).toFixed(4),
    ...(best ? ["1", ...point(pointOf(best)), ...attitude(best)] : NO_GHOST),
    t.toFixed(3), f.raFt, f.kt, f.fpm,
    traffic.length, ...traffic.flatMap(({ a, r, heading }) => [r.toFixed(2), a.toFixed(2), (heading * D).toFixed(2)]),
    smoke.length, ...smoke.flatMap((s) => [...point(s), s.w.toFixed(2), s.h.toFixed(2), s.opacity.toFixed(3)]),
  ].join(",");
  return { csv, frame: f };
}
