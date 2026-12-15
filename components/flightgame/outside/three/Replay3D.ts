// The landing's replay in 3D: the windshield's own airport and weather
// (Windshield3D) with the aircraft in it (a321.ts), its shadow on the
// runway, the tyres' smoke where they touched, and the camera beside it
// (replay/shot.ts). Everything it draws follows from the moment alone, so
// it can be played again, or from anywhere.
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type BufferGeometry, type Group } from "three";

import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";
import { GAME_ILS } from "@/sim/world/runways";

import { frameAt, NO_LOOK, orbit, shotAt, startOf, touchdowns, type Look } from "../../replay/shot";
import type { OutsideWeather } from "../scene";
import { fanSpin, NOSE_Z, planTriangles, ReplayAircraft, TAIL_Z } from "./a321";
import { toFrame } from "./camera";
import { LAYER } from "./shapes";
import { SUN, Windshield3D, type Windshield3DOptions } from "./Windshield3D";

const D2R = Math.PI / 180;
const SHADOW_M = 50;
const SHADOW_Y = 0.015; // just clear of the paint on the runway
const PUFFS = 9; // a wheel pair
const PUFF_STEP_M = 1.3;
const PUFF_S = 1.8;
const MIDDLE_AFT_M = (NOSE_Z + TAIL_Z) / 2; // the fuselage's middle, behind the centre of gravity
const MAIN = A320CEO_CFM56.landingGear!.main;

// The outline from above, soft at its edges (few pixels, smoothed as they
// are drawn).
function shadowTexture(body: BufferGeometry): CanvasTexture {
  const px = 160;
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(px / SHADOW_M, 0, 0, px / SHADOW_M, px / 2, px / 2);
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
  static async create(canvas: HTMLCanvasElement, track: ReplayTrack, weather: OutsideWeather, options: Windshield3DOptions = {}): Promise<Replay3D> {
    const view = await Windshield3D.create(canvas, options);
    view.setWeather(weather);
    return new Replay3D(view, new ReplayAircraft(weather, SUN, track), track, weather);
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
  private contacts: { axle: Group; radius: number; patch: Mesh<PlaneGeometry, MeshBasicMaterial> }[] = [];
  private puffs: Puff[] = [];
  private aspect = 1;
  private sunny: boolean;
  private eye = new Vector3();
  private fans: (t: number) => number;
  private at = new Vector3();

  private constructor(
    private view: Windshield3D,
    private aircraft: ReplayAircraft,
    private track: ReplayTrack,
    weather: OutsideWeather
  ) {
    this.sunny = weather.cloudBaseFt === undefined && weather.visibilityM >= 5000;
    this.fans = fanSpin(track);
    this.aircraft.object.rotation.order = "YXZ";
    view.add(this.aircraft.object);

    // The transparent pass draws after the aircraft. Keep the depth test
    // so the shadow stays under the wings, even from above.
    this.shadowMat = new MeshBasicMaterial({ map: shadowTexture(this.aircraft.body), transparent: true, depthWrite: false });
    this.shadow = new Mesh(new PlaneGeometry(SHADOW_M, SHADOW_M).rotateX(-Math.PI / 2), this.shadowMat);
    this.shadow.renderOrder = LAYER.marking + 1;
    this.shadow.frustumCulled = false;
    view.add(this.shadow);

    // The soft contact shadows directly under the tyres use the same
    // radial falloff as the smoke. Each fades with its own axle's height.
    const smoke = puffTexture();
    const { mains, nose } = aircraft.gear;
    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (const { axle, radius } of [...mains, nose]) {
      const patch = new Mesh(plane, new MeshBasicMaterial({ map: smoke, color: 0, transparent: true, depthWrite: false }));
      patch.renderOrder = this.shadow.renderOrder;
      patch.scale.set(3.6 * radius, 1, 2.6 * radius);
      view.add(patch);
      this.contacts.push({ axle, radius, patch });
    }
    for (const f of touchdowns(track)) {
      const h = f.hdg * D2R;
      const wheels = toFrame(f.n, f.e, 0.3);
      for (const s of [-1, 1]) {
        for (let k = 0; k < PUFFS; k++) {
          // Along the first metres the wheels spin up in.
          const fwd = -MAIN.aftM + k * PUFF_STEP_M;
          const right = s * MAIN.halfTrackM;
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
  render(t: number, look: Look = NO_LOOK, showGhost = false): ReplayFrame {
    if (this.ghost) {
      const { body, track } = this.ghost;
      body.visible = showGhost && t >= startOf(track) && t <= track.frames[track.frames.length - 1].t;
      if (body.visible) {
        const prior = frameAt(track, t);
        toFrame(prior.n, prior.e, prior.h, GAME_ILS, body.position);
        body.rotation.set(prior.pitch * D2R, -prior.hdg * D2R, -prior.bank * D2R);
      }
    }
    const f = frameAt(this.track, t);
    const o = this.aircraft.object;
    toFrame(f.n, f.e, f.h, GAME_ILS, o.position);
    o.rotation.set(f.pitch * D2R, -f.hdg * D2R, -f.bank * D2R);
    this.aircraft.set(f, this.fans(t));

    // Away from the sun by the height; under a cloud, below and faint,
    // gone as it climbs.
    const away = this.sunny ? f.h / SUN.y : 0;
    this.shadow.position.set(o.position.x - SUN.x * away, SHADOW_Y, o.position.z - SUN.z * away);
    this.shadow.rotation.y = -f.hdg * D2R;
    this.shadowMat.opacity = this.sunny ? 0.5 : 0.4 * Math.max(0, 1 - f.h / 22);
    for (const { axle, radius, patch } of this.contacts) {
      axle.getWorldPosition(patch.position);
      const gap = Math.max(0, patch.position.y - radius);
      patch.visible = this.aircraft.gear.object.visible && gap < radius;
      patch.material.opacity = 0.86 * Math.max(0, 1 - gap / radius);
      patch.position.y = SHADOW_Y;
      patch.rotation.y = this.shadow.rotation.y;
    }

    for (const p of this.puffs) {
      const age = t - p.t;
      p.sprite.visible = age > 0 && age < PUFF_S;
      if (!p.sprite.visible) continue;
      p.sprite.position.copy(p.at).addScaledVector(p.spread, age);
      p.sprite.scale.setScalar(1.6 + p.size * Math.sqrt(age));
      p.sprite.material.opacity = 0.42 * (1 - age / PUFF_S) ** 1.5;
    }

    const s = orbit(shotAt(f, this.aspect, startOf(this.track)), look);
    const c = GAME_ILS.runwayCourseRad;
    this.at.set(o.position.x - MIDDLE_AFT_M * Math.sin(c), s.lookUp, o.position.z + MIDDLE_AFT_M * Math.cos(c));
    this.eye.set(
      this.at.x + s.along * Math.sin(c) + s.right * Math.cos(c),
      s.up,
      this.at.z - s.along * Math.cos(c) + s.right * Math.sin(c)
    );
    this.view.renderFrom(this.eye, this.at, s.vFovDeg);
    return f;
  }

  dispose() {
    this.view.dispose();
  }
}
