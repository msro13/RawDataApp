// The landing's replay in 3D: the windshield's own airport and weather
// (Windshield3D) with the aircraft in it, its shadow on the
// runway, the tyres' smoke where they touched, and the camera beside it
// (replay/film.ts), all in the films' frame (SCENERY_ILS). Everything it draws follows from the moment alone, so
// it can be played again, or from anywhere. On an iPhone Unity draws the
// replay instead, in its own windshield's scenery (outside/unity/UnityReplay.tsx).
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type BufferGeometry, type Object3D } from "three";

import { DEFAULT_GAME_LIVERY, LIVERY_INFO, type GameAircraft, type GameLivery } from "@/components/aircraft/choice";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";
import { SCENERY_ILS } from "@/sim/world/runways";

import { Film, FILM_MODELS, ghostAt, MAX_SMOKE, pointOf, SMOKE } from "../../replay/film";
import { frameAt, NO_LOOK, type CameraMode, type Look } from "../../replay/shot";
import type { OutsideWeather } from "../scene";
import { planTriangles } from "./replayGeometry";
import { EXTERIORS, type Exterior } from "./liveries";
import { LAYER } from "./shapes";
import { skyFor } from "../sky";
import { sunDirection, Windshield3D, type Windshield3DOptions } from "./Windshield3D";

const D2R = Math.PI / 180;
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

export class Replay3D {
  static async create(canvas: HTMLCanvasElement, track: ReplayTrack, weather: OutsideWeather, options: Windshield3DOptions & { livery?: GameLivery } = {}): Promise<Replay3D> {
    const livery = options.livery ?? DEFAULT_GAME_LIVERY;
    const { aircraft: type } = LIVERY_INFO[livery];
    const [view, aircraft] = await Promise.all([Windshield3D.create(canvas, { ...options, ils: SCENERY_ILS }), EXTERIORS[livery]()]);
    view.setWeather(weather);
    return new Replay3D(view, aircraft, type, track, weather);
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

  private film: Film;
  private shadow: Mesh;
  private shadowMat: MeshBasicMaterial;
  private smoke: Sprite[] = [];
  private aspect = 1;
  private sunny: boolean;
  private sun: Vector3;
  private eye = new Vector3();
  private at = new Vector3();

  private constructor(
    private view: Windshield3D,
    private aircraft: Exterior,
    type: GameAircraft,
    private track: ReplayTrack,
    weather: OutsideWeather
  ) {
    const light = skyFor(weather);
    this.film = new Film(track, type, weather);
    this.sunny = !light.overcast && !light.night && weather.visibilityM >= 5000;
    this.sun = sunDirection(light, SCENERY_ILS);
    this.aircraft.object.rotation.order = "YXZ";
    view.add(this.aircraft.object);

    // The shadow lies on the paving like its markings, over them.
    const size = FILM_MODELS[type].shadow;
    this.shadowMat = new MeshBasicMaterial({ map: shadowTexture(this.aircraft.body, size), transparent: true, depthTest: false, depthWrite: false });
    this.shadow = new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), this.shadowMat);
    this.shadow.renderOrder = LAYER.marking + 1;
    this.shadow.frustumCulled = false;
    view.add(this.shadow);

    const map = puffTexture();
    const color = weather.rain && weather.rain !== "off" ? light.horizon : SMOKE;
    for (let i = 0; i < MAX_SMOKE; i++) {
      const sprite = new Sprite(new SpriteMaterial({ map, color, transparent: true, depthWrite: false }));
      sprite.renderOrder = LAYER.standing + 5;
      sprite.visible = false;
      view.add(sprite);
      this.smoke.push(sprite);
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
      const prior = showGhost ? ghostAt(this.ghost.track, t) : null;
      this.ghost.body.visible = !!prior;
      if (prior) place(this.ghost.body, prior);
    }
    const f = frameAt(this.track, t);
    const o = this.aircraft.object;
    place(o, f);
    this.aircraft.set(f, this.film.turns(t));

    // Away from the sun by the height; under a cloud, below and faint,
    // gone as it climbs.
    const away = this.sunny ? f.h / this.sun.y : 0;
    this.shadow.position.set(o.position.x - this.sun.x * away, 0, o.position.z - this.sun.z * away);
    this.shadow.rotation.y = -f.hdg * D2R;
    this.shadowMat.opacity = this.sunny ? 0.5 : 0.4 * Math.max(0, 1 - f.h / 22);

    const smoke = this.film.smoke(t);
    this.smoke.forEach((sprite, i) => {
      const s = smoke[i];
      sprite.visible = !!s;
      if (!s) return;
      sprite.position.set(s.x, s.y, -s.z);
      sprite.scale.set(s.w, s.h, 1);
      sprite.material.opacity = s.opacity;
    });

    const c = this.film.camera(f, look, this.aspect, camera);
    this.eye.set(c.eye.x, c.eye.y, -c.eye.z);
    this.at.set(c.at.x, c.at.y, -c.at.z);
    this.view.renderFrom(this.eye, this.at, c.vFovDeg, this.film.taxiSeconds(t), t);
    return f;
  }

  dispose() {
    this.view.dispose();
  }
}

function place(o: Object3D, f: ReplayFrame) {
  const p = pointOf(f);
  o.position.set(p.x, p.y, -p.z);
  o.rotation.set(f.pitch * D2R, -f.hdg * D2R, -f.bank * D2R);
}
