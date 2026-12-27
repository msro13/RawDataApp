// The windshield in 3D (decided 16 Nov 2026, the user: a Three.js
// prototype in place of the 2D canvas): the airport (airport.ts) under a
// sky with the sun, the land to the horizon, the weather of the setup as
// the 2D scene has it (the fog thinning things out with the distance, the
// lights carrying half as far again; under a ceiling the sky overcast and
// the cloud's base overhead, and through it the view going grey), from the
// same camera (camera.ts).
//
// Drawn by Three.js's WebGPU renderer (decided 20 Nov 2026, the user: the
// windshield on Metal; the plan's "Flight game world on Metal"
// row): WebGPU where the browser has it (iOS 26's web views draw it on
// Metal), WebGL 2 where it does not, the same shaders either way, written
// in TSL (lights.ts). On a canvas: the web's (OutsideView.web.tsx) and the
// app's web view's (OutsideCanvas.tsx), through WindshieldCanvas.tsx.
import {
  BackSide,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  Vector3,
  WebGPURenderer,
  type BufferGeometry,
  type Material,
  type Node,
  type Object3D,
  type PerspectiveCamera,
  type Texture,
} from "three/webgpu";
import {
  abs,
  dot,
  float,
  length,
  max,
  mix,
  normalize,
  output,
  positionLocal,
  positionView,
  positionWorld,
  cameraPosition,
  pow,
  renderGroup,
  sin,
  smoothstep,
  sRGBTransferEOTF,
  sRGBTransferOETF,
  step,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";

import { OUTSIDE as C } from "@/components/flightgame/theme";
import { type RunwayILS } from "@/sim/world/ils";
import { GAME_ILS, GAME_RUNWAY_ENDS, SCENERY_ILS } from "@/sim/world/runways";

import { layCountryside } from "../countryside";
import { cloudOf, eyeHeightM, FT, H_FOV_DEG, papiLights, RWY_HALF, RWY_LEN, type OutsidePose, type OutsideWeather } from "../scene";
import { skyFor } from "../sky";
import { buildAirport, LAYER, taxiwayLights } from "./airport";
import { newCamera, onRunway, placeCamera, toFrame } from "./camera";
import { countryside3d } from "./countryside3d";
import { lakeUniforms, lakeWater } from "./water";
import { LightPoints, lightUniforms } from "./lights";
import { hillsGeometry, RADAR_TURN_MS, type Windsock } from "./surroundings";
import { flat, layer, rect } from "./shapes";
import { Terrain3D, type TerrainSource } from "./terrain";
import { cloudTexture, grassTexture, landTexture, stillGrassTexture } from "./textures";

const D2R = Math.PI / 180;

// The sun stands where it does off the runway, whichever way that points
// (sky.ts's azimuths are for the scenery's course).
export function sunDirection({ az: sceneryAz, el }: { az: number; el: number }, ils: RunwayILS) {
  const az = sceneryAz + (ils.runwayCourseRad - SCENERY_ILS.runwayCourseRad) / D2R;
  return new Vector3(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R));
}
const CLEAR_M = 10_000;
const FAIR_DAY_M = 40_000;
const SKY_R = 100_000;
const GROUND_HALF = 100_000;
const CLOUD_TILE = 2000;
const CLOUD_HALF = 30_000;

const mixHex = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t);

export type Windshield3DOptions = {
  ils?: RunwayILS;
  // The real ground round the runway (terrain.ts: Malé's), drawn once
  // it is loaded; the plain ground and the made-up airport without it.
  terrain?: TerrainSource;
  runwayEnds?: [string, string];
  forceWebGL?: boolean; // WebGL 2 even where WebGPU is had (a test)
  // The picture behind Home (scripts/backdrop): the airport in more detail
  // and the airfield's grass mown in stripes, never in the game (9 Dec
  // 2026, the user).
  still?: boolean;
  onLost?: () => void; // the GPU device was lost: the 2D scene instead
};

type GpuAdapterInfo = { vendor?: string; architecture?: string; isFallbackAdapter?: boolean };
type NavigatorGpu = { gpu?: { requestAdapter(): Promise<{ info?: GpuAdapterInfo; isFallbackAdapter?: boolean } | null> } };

// Whether WebGPU is worth having here: a GPU's, not a software fallback
// (SwiftShader, as a browser without a GPU has: slow, and in headless
// Chromium unable to draw on a canvas at all), where WebGL 2 is better.
export async function webgpuUsable(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as NavigatorGpu).gpu;
    const adapter = gpu ? await gpu.requestAdapter() : null;
    if (!adapter) return false;
    const info = adapter.info ?? {};
    return !(info.isFallbackAdapter || adapter.isFallbackAdapter || /swiftshader/i.test(`${info.vendor} ${info.architecture}`));
  } catch {
    return false;
  }
}

export class Windshield3D {
  // The view on WebGPU where it is worth having, otherwise WebGL 2, once
  // the renderer is ready; fails where neither can be had (the 2D scene is
  // drawn instead).
  static async create(canvas: HTMLCanvasElement, options: Windshield3DOptions = {}): Promise<Windshield3D> {
    const forceWebGL = options.forceWebGL || !(await webgpuUsable());
    const view = new Windshield3D(canvas, { ...options, forceWebGL });
    await view.ready;
    return view;
  }

  // Settles once the renderer has its device.
  readonly ready: Promise<void>;
  private ok = false;
  private failures = 0; // frames in a row whose drawing threw
  private onLost?: () => void;
  private renderer: WebGPURenderer;
  private scene = new Scene();
  private camera = newCamera();
  private ils: RunwayILS;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private weather: OutsideWeather = { visibilityM: 10_000 };
  private sky: Mesh;
  private ground: Mesh;
  private cloud: Mesh;
  private inCloud: Mesh;
  private inCloudMat: MeshBasicMaterial;
  private hemi: HemisphereLight;
  private sun: DirectionalLight;
  private lights: LightPoints;
  private lowLight?: LightPoints;
  private wetSurface: Mesh;
  private papi: LightPoints;
  private moveTraffic?: (seconds: number) => void;
  private radar: Object3D | null = null;
  private windsock: Windsock | null = null;
  private terrain: Terrain3D | null = null;
  private lightU = lightUniforms();
  private lake = lakeUniforms();
  private textures: Texture[] = [];
  // The sky's colours and the fog's.
  private uHorizon = uniform(new Color());
  private uMid = uniform(new Color());
  private uTop = uniform(new Color());
  private uSun = uniform(1);
  private uSunDir = uniform(new Vector3());
  private uSunColour = uniform(new Color());
  private uWet = uniform(0);
  private uMidAt = uniform(0.25);
  private uFogColour = uniform(new Color()).setGroup(renderGroup);
  private uFogDensity = uniform(3 / 10_000).setGroup(renderGroup);

  private constructor(
    canvas: HTMLCanvasElement,
    { ils = GAME_ILS, terrain, runwayEnds = GAME_RUNWAY_ENDS, forceWebGL = false, onLost, still = false }: Windshield3DOptions = {}
  ) {
    this.ils = ils;
    this.onLost = onLost;
    // The depth reversed (1 near, 0 far, in floating point): the ground
    // keeps its order from the eye's 0.3 m to the haze 80 km off.
    this.renderer = new WebGPURenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      forceWebGL,
      reversedDepthBuffer: true,
    });
    // For the A320 deck's sun (cockpit/a320Light.ts); nothing outside casts.
    this.renderer.shadowMap.enabled = true;
    this.renderer.setClearColor(new Color(C.skyHorizon));
    this.renderer.onDeviceLost = () => {
      this.ok = false;
      onLost?.();
    };
    this.ready = this.renderer.init().then(() => {
      // The camera's projection is set by placeCamera, for the renderer's
      // depth range (WebGPU's 0 to 1, WebGL's −1 to 1).
      this.camera.coordinateSystem = this.renderer.coordinateSystem;
      // As the renderer would set it on the first frame, before placeCamera
      // builds that frame's projection (WebGL without EXT_clip_control
      // keeps the depth the usual way round).
      (this.camera as unknown as { _reversedDepth: boolean })._reversedDepth = this.renderer.reversedDepthBuffer;
      this.ok = true;
    });
    const scene = this.scene;
    scene.add(this.camera);

    // The fog as the 2D scene's: what is left of a thing d away is
    // exp(−3d / visibility), d its distance from the eye (three.js's own
    // exponential fog squares it, and goes by the depth ahead). Mixed in
    // sRGB, as the WebGL renderer mixed it, after the colours' conversion,
    // so the view looks as it did (in light, the same fog looks thicker).
    const fogged = length(positionView).mul(this.uFogDensity).negate().exp().oneMinus();
    const toSRGB = (c: Node<"vec3"> | Node<"color">) => sRGBTransferOETF(c) as unknown as Node<"vec3">;
    const toLinear = (c: Node<"vec3">) => sRGBTransferEOTF(c) as unknown as Node<"vec3">;
    (scene as Scene & { fogNode: Node | null }).fogNode = vec4(toLinear(mix(toSRGB(output.rgb), toSRGB(this.uFogColour), fogged)), output.a);

    // The sky: a sphere round the eye.
    const d = normalize(positionLocal);
    const e = d.y;
    const s = max(dot(d, this.uSunDir), 0);
    const graded = mix(mix(this.uHorizon, this.uMid, smoothstep(0, this.uMidAt, e)), this.uTop, smoothstep(this.uMidAt.mul(0.5), 0.9, e));
    const glare = pow(s, 900).mul(6).add(pow(s, 40).mul(0.12)).add(pow(s, 6).mul(0.06));
    const skyMat = new MeshBasicNodeMaterial({ side: BackSide, depthTest: false, depthWrite: false, fog: false });
    const cloudTex = cloudTexture();
    this.textures.push(cloudTex);
    // A shower without a specified base still has a textured, layered sky.
    // Project onto the sky itself so no far edge cuts across the gradient.
    const skyUv = d.xz.div(max(e, 0.025).mul(3));
    const moisture = texture(cloudTex, skyUv).r.add(texture(cloudTex, skyUv.mul(2.8)).r.mul(0.45)).sub(0.725);
    const shade = moisture.mul(smoothstep(0.015, 0.18, e)).mul(this.uWet).mul(1.6).add(1);
    skyMat.colorNode = graded.mul(shade).add(glare.mul(this.uSun).mul(this.uSunColour));
    this.sky = new Mesh(new SphereGeometry(SKY_R, 32, 16), skyMat);
    this.sky.renderOrder = LAYER.sky;
    this.sky.frustumCulled = false;
    scene.add(this.sky);

    // The land: one plane under the eye, to the horizon; its grass and its
    // fields placed by where they are, so it can follow the eye.
    const grass = still ? stillGrassTexture() : grassTexture();
    const land = landTexture();
    this.textures.push(grass, land);
    const dn = Math.cos(ils.runwayCourseRad);
    const de = Math.sin(ils.runwayCourseRad);
    const p = positionWorld.xz;
    const g = texture(grass, p.div(30)).rgb.mul(mix(vec3(1), texture(land, p.div(900)).rgb.mul(2), 0.5));
    const fields = texture(land, p.div(8000)).rgb.mul(2);
    const along = dot(p, vec2(de, -dn));
    const across = dot(p, vec2(dn, de));
    const dx = max(max(along.negate().sub(1200), along.sub(RWY_LEN + 700)), 0);
    const dz = max(abs(across).sub(750), 0);
    const k = smoothstep(0, 900, length(vec2(dx, dz)));
    // The still's airfield mown in stripes 12 m wide along the runway,
    // fading out with the airfield.
    const mown = still ? mix(float(1.045), float(0.955), step(0, sin(across.mul(Math.PI / 12)))).mul(k.oneMinus()).add(k) : float(1);
    const landColour = g.mul(mix(vec3(1), fields, k)).mul(mown);
    const groundMat = new MeshLambertNodeMaterial({ depthTest: false });
    groundMat.colorNode = landColour;
    // In pieces: a GPU can drop a single triangle this large as it clips it.
    const groundGeom = new PlaneGeometry(2 * GROUND_HALF, 2 * GROUND_HALF, 64, 64);
    groundGeom.rotateX(-Math.PI / 2);
    this.ground = new Mesh(groundGeom, groundMat);
    this.ground.renderOrder = LAYER.ground;
    this.ground.frustumCulled = false;
    scene.add(this.ground);

    // The cloud's base, overhead under a ceiling.
    cloudTex.repeat.set((2 * CLOUD_HALF) / CLOUD_TILE, (2 * CLOUD_HALF) / CLOUD_TILE);
    const cloudMat = new MeshBasicMaterial({
      map: cloudTex,
      color: new Color(C.overcast).multiplyScalar(2),
      depthTest: false,
      depthWrite: false,
    });
    const cloudGeom = new PlaneGeometry(2 * CLOUD_HALF, 2 * CLOUD_HALF);
    cloudGeom.rotateX(Math.PI / 2); // facing down
    this.cloud = new Mesh(cloudGeom, cloudMat);
    this.cloud.renderOrder = LAYER.cloud;
    this.cloud.frustumCulled = false;
    scene.add(this.cloud);

    // The real ground, under the airport's runway.
    if (terrain) {
      this.terrain = new Terrain3D(terrain);
      scene.add(this.terrain.group);
    }

    // The airport: with the real ground, only the runway (the rest is in
    // the ground's picture).
    const airport = buildAirport(ils.runwayCourseRad, { generic: !terrain, ends: runwayEnds, site: terrain ? "male" : undefined, still });
    airport.group.position.copy(onRunway(0, 0, 0, ils));
    scene.add(airport.group);
    // A patchy film over the pavement. Near grazing incidence it mirrors
    // the horizon. Narrow pools stretch the edge and inset lights toward
    // the pilot, breaking up with the surface grain.
    const water = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true });
    const grain = texture(cloudTex, positionLocal.zx.div(vec2(9, 26))).r;
    const ripple = texture(cloudTex, positionLocal.zx.div(vec2(2.4, 0.85))).r;
    const grazing = pow(abs(normalize(positionWorld.sub(cameraPosition)).y).oneMinus(), 5);
    const pool = smoothstep(0.33, 0.72, grain.mul(0.75).add(ripple.mul(0.25)));
    const offset = abs(positionLocal.z.add(ripple.sub(0.5).mul(0.5)));
    const track = max(offset.mul(-2.4).exp(), abs(offset.sub(RWY_HALF - 1)).mul(-1.3).exp());
    const reflection = track.mul(pow(max(sin(positionLocal.x.mul(Math.PI * 2 / 15)), 0), 3)).mul(ripple);
    water.colorNode = this.uHorizon.mul(grazing.mul(0.55)).add(reflection.mul(vec3(1.6, 1.4, 1.1)));
    water.opacityNode = pool.mul(0.32).add(0.09).add(reflection.mul(0.4)).mul(this.uWet);
    this.wetSurface = layer(flat([rect(0, RWY_LEN, -RWY_HALF, RWY_HALF)]), water, LAYER.marking + 0.5);
    water.depthTest = true;
    this.wetSurface.position.y = 0.04;
    airport.group.add(this.wetSurface);
    this.moveTraffic = airport.moveTraffic;
    this.radar = airport.radar ?? null;
    this.windsock = airport.windsock ?? null;

    // The hills round the made-up airport (surroundings.ts), in the land's
    // own colours, so they rise out of it without a seam.
    if (!terrain) {
      const country = layCountryside();
      const lake = lakeWater(country, this.lake, {
        horizon: this.uHorizon, mid: this.uMid, top: this.uTop, sun: this.uSunColour,
        direction: this.uSunDir, direct: this.uSun, wet: this.uWet,
      }, ils.runwayCourseRad);
      this.textures.push(lake.map);
      airport.group.add(countryside3d(country, lake.material));

      const hillMat = new MeshLambertNodeMaterial({ vertexColors: true });
      hillMat.colorNode = landColour;
      const hills = new Mesh(hillsGeometry(), hillMat);
      hills.renderOrder = LAYER.standing;
      airport.group.add(hills);
    }

    // Sunlight and the light of the sky.
    this.hemi = new HemisphereLight(0xdde6ee, 0x5c5a48, 1.6);
    this.sun = new DirectionalLight(0xfff4e2, 1.9);
    scene.add(this.hemi, this.sun, this.sun.target);

    // The lights; the PAPI's colours change with where the eye is.
    this.lights = new LightPoints(airport.lights, this.lightU);
    airport.group.add(this.lights.sprite);
    if (!terrain && !still) {
      const extra = taxiwayLights();
      for (let a = 7.5; a < RWY_LEN; a += 15) {
        const left = RWY_LEN - a;
        extra.push([a, 0, left < 300 || (left < 900 && a % 30 < 15) ? "red" : "white"]);
      }
      for (let a = 60; a <= 900; a += 30)
        for (const r of [18, 21, 24]) extra.push([a, r, "white"], [a, -r, "white"]);
      this.lowLight = new LightPoints(extra, this.lightU, false, true);
      airport.group.add(this.lowLight.sprite);
    }
    this.papi = new LightPoints(papiLights({ northM: 0, eastM: 0, heightFt: 0, headingDeg: 0, pitchDeg: 0, bankDeg: 0 }, ils), this.lightU, true);
    airport.group.add(this.papi.sprite);

    // Through the cloud: a grey wash over the view.
    this.inCloudMat = new MeshBasicMaterial({ color: new Color(C.overcast), transparent: true, depthTest: false, depthWrite: false, fog: false });
    this.inCloud = new Mesh(new PlaneGeometry(20, 20), this.inCloudMat);
    this.inCloud.position.set(0, 0, -1);
    this.inCloud.renderOrder = LAYER.inCloud;
    this.inCloud.frustumCulled = false;
    this.camera.add(this.inCloud);

    this.setWeather(this.weather);
  }

  setSize(w: number, h: number, dpr: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.w, this.h, false);
  }

  setWeather(weather: OutsideWeather) {
    this.weather = weather;
    // The setup's clearest weather, 10 km, is "10 km or more": a fair
    // day's 40 km in 3D, where the fog thins things in light as the eye
    // sees it (the 2D scene mixed its colours, and looked clearer).
    const vis = weather.visibilityM >= CLEAR_M ? FAIR_DAY_M : Math.max(50, weather.visibilityM);
    const light = skyFor(weather);
    const { overcast, wet, night } = light;
    const horizon = new Color(light.horizon);
    this.uFogColour.value.copy(horizon);
    this.uFogDensity.value = 3 / vis;
    this.uHorizon.value.copy(horizon);
    this.uMid.value.copy(!overcast && light.top === C.skyTop ? mixHex(C.skyHorizon, C.skyTop, 0.6) : new Color(light.mid));
    this.uTop.value.set(light.top);
    this.uMidAt.value = overcast ? 0.09 : light.el < 10 ? 0.13 : 0.25;
    this.uSun.value = overcast || night ? 0 : 1;
    this.uSunDir.value.copy(sunDirection(light, this.ils));
    this.uSunColour.value.set(light.sun);
    this.hemi.intensity = light.ambient;
    this.hemi.color.set(night ? "#a9c7ff" : wet ? "#c4d0e0" : "#dde6ee");
    this.sun.position.copy(this.uSunDir.value).multiplyScalar(1000);
    this.sun.color.set(light.sun);
    this.sun.intensity = light.direct;
    this.inCloudMat.color.set(light.cloud);
    (this.cloud.material as MeshBasicMaterial).color.set(light.cloud).multiplyScalar(2);
    this.cloud.visible = weather.cloudBaseFt !== undefined;
    if (weather.cloudBaseFt !== undefined) this.cloud.position.y = weather.cloudBaseFt * FT + this.ils.thresholdElevation_m;
    this.lightU.vis.value = vis;
    this.lightU.glow.value = light.glow;
    if (this.lowLight) this.lowLight.sprite.visible = wet || night || weather.timeOfDay === "dawn" || weather.timeOfDay === "dusk";
    this.wetSurface.visible = wet;
    this.uWet.value = !wet ? 0 : weather.rain === "light" ? 0.55 : weather.rain === "steady" ? 0.8 : 1;
    this.windsock?.setWind(weather.wind);
    const from = (weather.wind?.fromDeg ?? 330) * D2R;
    this.lake.wind.value.set(-Math.sin(from), Math.cos(from), Math.min(1, (weather.wind?.speedKt ?? 0) / 22));
  }

  // Draws the view for the pose, the nose pointing at `nose` (noseLine).
  render(pose: OutsidePose, nose: number) {
    if (!this.ok) return;
    placeCamera(this.camera, this.w, this.h, nose, pose, this.ils);
    this.draw(pose, this.w / 2 / Math.tan((H_FOV_DEG / 2) * D2R));
  }

  // The interior and the scenery share a lens. Keep the cabin in its
  // own metre-scale frame, clear of the airport's fog and depth buffer.
  renderCockpit(pose: OutsidePose, cabin: Scene, head: PerspectiveCamera) {
    if (!this.ok) return;
    const cam = this.camera;
    toFrame(pose.northM, pose.eastM, eyeHeightM(pose), this.ils, cam.position);
    cam.rotation.set(pose.pitchDeg * D2R, -pose.headingDeg * D2R, -pose.bankDeg * D2R, "YXZ");
    // Offset in the aircraft frame before the pilot turns their head.
    cam.translateX(head.position.x);
    cam.quaternion.multiply(head.quaternion);
    cam.fov = head.fov;
    cam.aspect = head.aspect;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    this.draw(pose, this.h / 2 / Math.tan(cam.fov * D2R / 2));
    this.renderer.autoClearColor = false;
    try {
      this.renderer.render(cabin, head);
    } finally {
      this.renderer.autoClearColor = true;
    }
  }

  // Something more in the world (the replay's aircraft, Replay3D.ts), in
  // the camera's frame (camera.ts). The lights then go behind it: from the
  // cockpit nothing ever stands before them, so they take no depth test.
  add(o: Object3D) {
    this.scene.add(o);
    for (const l of [this.lights, this.papi]) l.sprite.material.depthTest = true;
    if (this.lowLight) this.lowLight.sprite.material.depthTest = true;
  }

  // Draws the view from a camera anywhere, looking at a point (the
  // replay's, beside the aircraft).
  renderFrom(eye: Vector3, at: Vector3, vFovDeg: number, taxiSeconds = 0, simSeconds = taxiSeconds) {
    if (!this.ok) return;
    const cam = this.camera;
    cam.fov = vFovDeg;
    cam.aspect = this.w / this.h;
    cam.position.copy(eye);
    cam.up.set(0, 1, 0);
    cam.lookAt(at);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    const ft = eye.y / FT;
    const northM = this.ils.thresholdX_m - eye.z;
    const eastM = this.ils.thresholdY_m + eye.x;
    this.draw({ northM, eastM, taxiSeconds, simSeconds, heightFt: ft, eyeFt: ft, headingDeg: 0, pitchDeg: 0, bankDeg: 0 }, this.h / 2 / Math.tan((vFovDeg / 2) * D2R));
  }

  // The frame, the camera placed: `pose` where its eye is, `focal` its
  // focal length in px.
  private draw(pose: OutsidePose, focal: number) {
    const cam = this.camera;
    const snap = (v: number, s: number) => Math.round(v / s) * s;
    this.sky.position.copy(cam.position);
    this.ground.position.set(snap(cam.position.x, 1000), 0, snap(cam.position.z, 1000));
    this.cloud.position.x = snap(cam.position.x, CLOUD_TILE);
    this.cloud.position.z = snap(cam.position.z, CLOUD_TILE);
    if (this.terrain) {
      this.terrain.update(cam.position);
      this.ground.visible = !this.terrain.ready;
    }
    const thick = cloudOf(pose, this.weather);
    this.inCloud.visible = thick > 0;
    this.inCloudMat.opacity = thick;
    this.lightU.focal.value = focal;
    this.lightU.dpr.value = this.dpr;
    this.papi.setColours(papiLights(pose, this.ils).map(([, , colour]) => colour));
    this.lake.seconds.value = pose.simSeconds ?? pose.taxiSeconds ?? performance.now() / 1000;
    this.moveTraffic?.(pose.taxiSeconds ?? pose.simSeconds ?? 0);
    if (this.radar) this.radar.rotation.y = ((performance.now() % RADAR_TURN_MS) / RADAR_TURN_MS) * Math.PI * 2;
    // A frame that throws leaves the canvas blank: a few in a row, and the
    // view gives way to the 2D scene (onLost), rather than stay black.
    try {
      this.renderer.render(this.scene, cam);
      this.failures = 0;
    } catch (e) {
      console.warn("windshield: frame failed", e);
      if (++this.failures >= 3) {
        this.ok = false;
        this.onLost?.();
      }
    }
  }

  dispose() {
    this.ok = false;
    this.terrain?.dispose();
    const seen = new Set<Material | BufferGeometry | Texture>();
    this.scene.traverse((o: Object3D) => {
      const m = o as Mesh;
      if (m.geometry) seen.add(m.geometry);
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        seen.add(mat);
        for (const v of Object.values(mat)) if (v && (v as Texture).isTexture) seen.add(v as Texture);
      }
    });
    for (const t of this.textures) seen.add(t);
    for (const x of seen) x.dispose();
    this.renderer.dispose();
  }
}
