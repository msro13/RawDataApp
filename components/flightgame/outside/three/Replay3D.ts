// The landing's replay in 3D: the windshield's own airport and weather
// (Windshield3D) with the aircraft in it, its shadow on the
// runway, the tyres' smoke where they touched, and the camera beside it
// (replay/shot.ts), all in the films' frame (SCENERY_ILS). Everything it draws follows from the moment alone, so
// it can be played again, or from anywhere.
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type BufferGeometry } from "three";

import { DEFAULT_GAME_LIVERY, LIVERY_INFO, type GameAircraft, type GameLivery } from "@/components/aircraft/choice";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";
import { SCENERY_ILS } from "@/sim/world/runways";

import { frameAt, NO_LOOK, orbit, runwayShot, shotAt, startOf, touchdowns, zoomFov, type CameraMode, type Look } from "../../replay/shot";
import type { OutsideWeather } from "../scene";
import { fanSpin, planTriangles } from "./replayGeometry";
import { toFrame } from "./camera";
import { EXTERIORS, type Exterior } from "./liveries";
import { LAYER } from "./shapes";
import { skyFor } from "../sky";
import { WIPERS } from "../rain";
import { sunDirection, Windshield3D, type Windshield3DOptions } from "./Windshield3D";

const D2R = Math.PI / 180;
// Both visuals follow the same recorded A320 flight. Frame the longer body
// and wider wings at their own scale, with smoke at the actual bogies.
type Model = {
  shadow: number;
  scale: number;
  middle: number;
  halfTrack: number;
};
const MAIN = A320CEO_CFM56.landingGear!.main;
const MODELS: Record<GameAircraft, Model> = {
  A320: { shadow: 46, scale: 0.92, middle: 2.58, halfTrack: MAIN.halfTrackM },
  A350: { shadow: 76, scale: 1.55, middle: 3.37, halfTrack: 4.65 },
};
const PUFFS = 9; // a wheel pair
const PUFF_STEP_M = 1.3;
const PUFF_S = 1.8;

// The outline from above, soft at its edges (few pixels, smoothed as they
// are drawn).
function shadowTexture(body: BufferGeometry, size: number): CanvasTexture {
  const px = 160;
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(px / size, 0, 0, px / size, px / 2, px / 2);
  ctx.fillStyle = "#000";
  ctx.beginPath();
  for (const poly of planTriangles(body)) {
    // All wound one way, so where two overlap stays filled.
    let area = 0;
    poly.forEach(([x, z], i) => {
      const [x2, z2] = poly[(i + 1) % poly.length];
      area += x * z2 - x2 * z;
    });
    (area > 0 ? poly : [...poly].reverse()).forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.closePath();
  }
  ctx.fill();
  return new CanvasTexture(c);
}

function puffTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.5, "rgba(255,255,255,0.4)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

type Puff = { sprite: Sprite; t: number; at: Vector3; spread: Vector3; size: number };

export class Replay3D {
  static async create(canvas: HTMLCanvasElement, track: ReplayTrack, weather: OutsideWeather, options: Windshield3DOptions & { livery?: GameLivery } = {}): Promise<Replay3D> {
    const livery = options.livery ?? DEFAULT_GAME_LIVERY;
    const model = MODELS[LIVERY_INFO[livery].aircraft];
    const [view, aircraft] = await Promise.all([Windshield3D.create(canvas, { ...options, ils: SCENERY_ILS }), EXTERIORS[livery]()]);
    view.setWeather(weather);
    return new Replay3D(view, aircraft, model, track, weather);
  }

  private ghost?: { body: Mesh; track: ReplayTrack };

  setGhost(track: ReplayTrack) {
    const body = new Mesh(this.aircraft.body, new MeshBasicMaterial({
      color: "#5aa5ff", transparent: true, opacity: 0.33, depthWrite: false,
    }));
    body.rotation.order = "YXZ";
    body.renderOrder = LAYER.standing + 4;
    this.view.add(body);
    this.ghost = { body, track };
  }

  private shadow: Mesh;
  private shadowMat: MeshBasicMaterial;
  private puffs: Puff[] = [];
  private spray: Sprite[] = [];
  private wetness = 0;
  private aspect = 1;
  private sunny: boolean;
  private sun: Vector3;
  private eye = new Vector3();
  private touchdown: Vector3;
  private fans: (t: number) => number;
  private at = new Vector3();

  private constructor(
    private view: Windshield3D,
    private aircraft: Exterior,
    private model: Model,
    private track: ReplayTrack,
    weather: OutsideWeather
  ) {
    const light = skyFor(weather);
    this.sunny = !light.overcast && !light.night && weather.visibilityM >= 5000;
    this.sun = sunDirection(light, SCENERY_ILS);
    this.fans = fanSpin(track);
    // Time zero is the first contact, including replays with a bounce or crash.
    const td = frameAt(track, 0);
    this.touchdown = toFrame(td.n, td.e, 0, SCENERY_ILS);
    this.aircraft.object.rotation.order = "YXZ";
    view.add(this.aircraft.object);

    // The shadow lies on the paving like its markings, over them.
    this.shadowMat = new MeshBasicMaterial({ map: shadowTexture(this.aircraft.body, model.shadow), transparent: true, depthTest: false, depthWrite: false });
    this.shadow = new Mesh(new PlaneGeometry(model.shadow, model.shadow).rotateX(-Math.PI / 2), this.shadowMat);
    this.shadow.renderOrder = LAYER.marking + 1;
    this.shadow.frustumCulled = false;
    view.add(this.shadow);

    const smoke = puffTexture();
    if (weather.rain && weather.rain !== "off") {
      this.wetness = WIPERS[weather.rain].density;
      for (let i = 0; i < 24; i++) {
        const plume = new Sprite(new SpriteMaterial({ map: smoke, color: light.horizon, transparent: true, depthWrite: false }));
        plume.renderOrder = LAYER.standing + 5;
        view.add(plume);
        this.spray.push(plume);
      }
      return;
    }
    for (const f of touchdowns(track)) {
      const h = f.hdg * D2R;
      const wheels = toFrame(f.n, f.e, 0.3, SCENERY_ILS);
      for (const s of [-1, 1]) {
        for (let k = 0; k < PUFFS; k++) {
          // Along the first metres the wheels spin up in.
          const fwd = -MAIN.aftM + k * PUFF_STEP_M;
          const right = s * this.model.halfTrack;
          const at = wheels.clone().add(new Vector3(Math.sin(h) * fwd + Math.cos(h) * right, 0, -Math.cos(h) * fwd + Math.sin(h) * right));
          const sprite = new Sprite(new SpriteMaterial({ map: smoke, color: "#dfe3e6", transparent: true, depthWrite: false }));
          sprite.renderOrder = LAYER.standing + 5;
          sprite.visible = false;
          view.add(sprite);
          this.puffs.push({ sprite, t: f.t + (k * PUFF_STEP_M) / 68, at, spread: new Vector3(s * 0.5, 0.5 + 0.2 * ((k * 5) % 4), 0.5 * (((k * 7) % 5) - 2)), size: 2.4 + 0.7 * ((k * 7) % 4) });
        }
      }
    }
  }

  setSize(w: number, h: number, dpr: number) {
    this.aspect = w / Math.max(1, h);
    this.view.setSize(w, h, dpr);
  }

  // Draws the moment t (s from the touchdown), the camera swung round by
  // the pilot's look; what it shows.
  render(t: number, look: Look = NO_LOOK, showGhost = false, camera: CameraMode = "follow"): ReplayFrame {
    if (this.ghost) {
      const { body, track } = this.ghost;
      body.visible = showGhost && t >= startOf(track) && t <= track.frames[track.frames.length - 1].t;
      if (body.visible) {
        const prior = frameAt(track, t);
        toFrame(prior.n, prior.e, prior.h, SCENERY_ILS, body.position);
        body.rotation.set(prior.pitch * D2R, -prior.hdg * D2R, -prior.bank * D2R);
      }
    }
    const f = frameAt(this.track, t);
    const o = this.aircraft.object;
    toFrame(f.n, f.e, f.h, SCENERY_ILS, o.position);
    o.rotation.set(f.pitch * D2R, -f.hdg * D2R, -f.bank * D2R);
    this.aircraft.set(f, this.fans(t));

    // Away from the sun by the height; under a cloud, below and faint,
    // gone as it climbs.
    const away = this.sunny ? f.h / this.sun.y : 0;
    this.shadow.position.set(o.position.x - this.sun.x * away, 0, o.position.z - this.sun.z * away);
    this.shadow.rotation.y = -f.hdg * D2R;
    this.shadowMat.opacity = this.sunny ? 0.5 : 0.4 * Math.max(0, 1 - f.h / 22);

    for (const p of this.puffs) {
      const age = t - p.t;
      p.sprite.visible = age > 0 && age < PUFF_S;
      if (!p.sprite.visible) continue;
      p.sprite.position.copy(p.at).addScaledVector(p.spread, age);
      p.sprite.scale.setScalar(1.6 + p.size * Math.sqrt(age));
      p.sprite.material.opacity = 0.42 * (1 - age / PUFF_S) ** 1.5;
    }

    // In the wet, spray trails the tyre contact patches throughout rollout.
    // Sample earlier frames so the trails also follow turns, bounces and seeks.
    for (let i = 0; i < this.spray.length; i += 2) {
      const age = ((t * 1.7 + i / this.spray.length) % 1 + 1) % 1;
      const old = frameAt(this.track, t - age * 0.58);
      const h = old.hdg * D2R;
      const speed = Math.min(1, old.kt / 130);
      for (let j = 0; j < 2; j++) {
        const plume = this.spray[i + j];
        plume.visible = old.wheels && old.gear > 0.9 && old.kt > 12;
        if (!plume.visible) continue;
        const side = (j * 2 - 1) * (MAIN.halfTrackM + age * 1.7);
        toFrame(old.n, old.e, 0.25 + age * 1.3 * speed, SCENERY_ILS, plume.position);
        plume.position.x += side * Math.cos(h) - MAIN.aftM * Math.sin(h);
        plume.position.z += side * Math.sin(h) + MAIN.aftM * Math.cos(h);
        plume.scale.set(4 + 10 * age, 1.5 + 6 * age * speed, 1);
        plume.material.opacity = 0.6 * this.wetness * speed * (1 - age) ** 1.6;
      }
    }

    const fixed = camera === "runway";
    const s = fixed
      ? runwayShot(f, this.aspect, this.model.scale)
      : orbit(shotAt(f, this.aspect, startOf(this.track), this.model.scale), look);
    const c = SCENERY_ILS.runwayCourseRad;
    this.at.set(o.position.x - this.model.middle * Math.sin(c), s.lookUp, o.position.z + this.model.middle * Math.cos(c));
    const origin = fixed ? this.touchdown : this.at;
    this.eye.set(
      origin.x + s.along * Math.sin(c) + s.right * Math.cos(c),
      s.up,
      origin.z - s.along * Math.cos(c) + s.right * Math.sin(c)
    );
    const taxiTime = this.track.taxiSecondsAtTouchdown;
    this.view.renderFrom(this.eye, this.at, zoomFov(s.vFovDeg, look.zoom), taxiTime === undefined ? 0 : taxiTime + t);
    return f;
  }

  dispose() {
    this.view.dispose();
  }
}
