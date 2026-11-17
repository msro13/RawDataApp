// The windshield in 3D (decided 16 Nov 2026, the user: a Three.js
// prototype in place of the 2D canvas): the airport (airport.ts) under a
// sky with the sun, the land to the horizon, the weather of the setup as
// the 2D scene has it (the fog thinning things out with the distance, the
// lights carrying half as far again; under a ceiling the sky overcast and
// the cloud's base overhead, and through it the view going grey), from the
// same camera (camera.ts).
//
// Drawn with WebGL on a canvas: the web's (OutsideView.web.tsx) and the
// app's web view's (OutsideCanvas.tsx), through WindshieldCanvas.tsx.
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Points,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from "three";

import { OUTSIDE as C } from "@/components/flightgame/theme";
import { defaultILS, type RunwayILS } from "@/sim/world/ils";

import { cloudOf, FT, H_FOV_DEG, papiLights, RWY_LEN, type Light, type LightColour, type OutsidePose, type OutsideWeather } from "../scene";
import { buildAirport, LAYER } from "./airport";
import { newCamera, onRunway, placeCamera } from "./camera";
import { cloudTexture, grassTexture, landTexture } from "./textures";

const D2R = Math.PI / 180;

// The fog as the 2D scene's: what is left of a thing d away is
// exp(−3d / visibility), d its distance from the eye (three.js's own
// exponential fog squares it, and goes by the depth ahead).
ShaderChunk.fog_vertex = `
#ifdef USE_FOG
	vFogDepth = length( mvPosition.xyz );
#endif
`;
ShaderChunk.fog_fragment = `
#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`;

// The sun: from the south-south-east, 38° up.
const SUN = new Vector3(Math.sin(160 * D2R) * Math.cos(38 * D2R), Math.sin(38 * D2R), -Math.cos(160 * D2R) * Math.cos(38 * D2R)).normalize();
const CLEAR_M = 10_000;
const FAIR_DAY_M = 40_000;
const SKY_R = 100_000;
const GROUND_HALF = 100_000;
const CLOUD_TILE = 2000;
const CLOUD_HALF = 30_000;

const SKY_VERTEX = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAGMENT = `
uniform vec3 uHorizon;
uniform vec3 uMid;
uniform vec3 uTop;
uniform vec3 uSunDir;
uniform float uSun;
uniform float uMidAt;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float e = d.y;
  vec3 c = uHorizon;
  if (e > 0.0) {
    c = mix(uHorizon, uMid, smoothstep(0.0, uMidAt, e));
    c = mix(c, uTop, smoothstep(uMidAt * 0.5, 0.9, e));
  }
  float s = max(dot(d, uSunDir), 0.0);
  c += uSun * (pow(s, 900.0) * 6.0 + pow(s, 40.0) * 0.12 + pow(s, 6.0) * 0.06) * vec3(1.0, 0.94, 0.82);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// The lights: points a few pixels across, as bright as the 2D scene draws
// them (lightShown over 1.5 times the visibility), glowing in fog.
const LIGHT_VERTEX = `
attribute vec3 tint;
uniform float uFocal;
uniform float uDpr;
uniform float uVis;
uniform float uGlow;
varying vec3 vTint;
varying float vShown;
varying float vCore;
float lightShown(float left) {
  float lim = pow(0.05, 1.0 / 2.2);
  return max(0.0, (pow(left, 1.0 / 2.2) - lim) / (1.0 - lim));
}
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = length(mv.xyz);
  float s = clamp(uFocal * 0.22 / d, 0.5, 2.2);
  float k = uGlow > 0.0 ? 3.0 : 1.0;
  gl_PointSize = 2.0 * s * k * uDpr + 1.5;
  vCore = (2.0 * s * uDpr) / gl_PointSize;
  vShown = lightShown(exp(-3.0 * d / (1.5 * uVis)));
  vTint = tint;
  gl_Position = projectionMatrix * mv;
}`;
const LIGHT_FRAGMENT = `
uniform float uGlow;
varying vec3 vTint;
varying float vShown;
varying float vCore;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(vCore * 0.8, vCore * 1.15, r);
  float halo = uGlow > 0.0 ? pow(max(1.0 - r, 0.0), 1.6) * uGlow * 1.3 : 0.0;
  float a = max(core * (uGlow > 0.0 ? 1.0 : 0.85), halo) * vShown;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vTint * a, 1.0);
  #include <colorspace_fragment>
}`;

const LIGHT_COLOUR: Record<LightColour, Color> = {
  white: new Color(C.lightWhite),
  green: new Color(C.lightGreen),
  red: new Color(C.lightRed),
};

const mix = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t);

export class Windshield3D {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = newCamera();
  private ils: RunwayILS;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private vis = 10_000;
  private weather: OutsideWeather = { visibilityM: 10_000 };
  private sky: Mesh;
  private skyMat: ShaderMaterial;
  private ground: Mesh;
  private cloud: Mesh;
  private cloudMat: MeshBasicMaterial;
  private inCloud: Mesh;
  private inCloudMat: MeshBasicMaterial;
  private hemi: HemisphereLight;
  private sun: DirectionalLight;
  private lightMat: ShaderMaterial;
  private papi: Points;
  private textures: Texture[] = [];

  // Throws where WebGL 2 cannot be had: the 2D scene is drawn instead.
  constructor(canvas: HTMLCanvasElement, ils: RunwayILS = defaultILS) {
    this.ils = ils;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(new Color(C.skyHorizon));
    const scene = this.scene;
    scene.add(this.camera);

    // The sky: a sphere round the eye.
    this.skyMat = new ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uHorizon: { value: new Color() },
        uMid: { value: new Color() },
        uTop: { value: new Color() },
        uSunDir: { value: SUN },
        uSun: { value: 1 },
        uMidAt: { value: 0.25 },
      },
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    this.sky = new Mesh(new SphereGeometry(SKY_R, 32, 16), this.skyMat);
    this.sky.renderOrder = LAYER.sky;
    this.sky.frustumCulled = false;
    scene.add(this.sky);

    // The land: one plane under the eye, to the horizon; its grass and its
    // fields placed by where they are, so it can follow the eye.
    const grass = grassTexture();
    const land = landTexture();
    this.textures.push(grass, land);
    const groundMat = new MeshLambertMaterial({ color: 0xffffff, depthTest: false });
    const dn = Math.cos(ils.runwayCourseRad);
    const de = Math.sin(ils.runwayCourseRad);
    groundMat.onBeforeCompile = (shader) => {
      shader.uniforms.uGrass = { value: grass };
      shader.uniforms.uLand = { value: land };
      shader.uniforms.uAlong = { value: new Vector2(de, -dn) };
      shader.uniforms.uAcross = { value: new Vector2(dn, de) };
      shader.uniforms.uRwyLen = { value: RWY_LEN };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vWorldXZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec2 vWorldXZ;\nuniform sampler2D uGrass;\nuniform sampler2D uLand;\nuniform vec2 uAlong;\nuniform vec2 uAcross;\nuniform float uRwyLen;"
        )
        .replace(
          "#include <map_fragment>",
          `vec2 p = vWorldXZ;
          vec3 g = texture2D(uGrass, p / 30.0).rgb * mix(vec3(1.0), texture2D(uLand, p / 900.0).rgb * 2.0, 0.5);
          vec3 fields = texture2D(uLand, p / 8000.0).rgb * 2.0;
          float along = dot(p, uAlong);
          float across = dot(p, uAcross);
          float dx = max(max(-along - 1200.0, along - uRwyLen - 700.0), 0.0);
          float dz = max(abs(across) - 750.0, 0.0);
          float k = smoothstep(0.0, 900.0, length(vec2(dx, dz)));
          diffuseColor.rgb *= g * mix(vec3(1.0), fields, k);`
        );
    };
    // In pieces: a GPU can drop a single triangle this large as it clips it.
    const groundGeom = new PlaneGeometry(2 * GROUND_HALF, 2 * GROUND_HALF, 64, 64);
    groundGeom.rotateX(-Math.PI / 2);
    this.ground = new Mesh(groundGeom, groundMat);
    this.ground.renderOrder = LAYER.ground;
    this.ground.frustumCulled = false;
    scene.add(this.ground);

    // The cloud's base, overhead under a ceiling.
    const cloudTex = cloudTexture();
    cloudTex.repeat.set((2 * CLOUD_HALF) / CLOUD_TILE, (2 * CLOUD_HALF) / CLOUD_TILE);
    this.textures.push(cloudTex);
    this.cloudMat = new MeshBasicMaterial({ map: cloudTex, color: new Color(C.overcast).multiplyScalar(2), depthTest: false });
    const cloudGeom = new PlaneGeometry(2 * CLOUD_HALF, 2 * CLOUD_HALF);
    cloudGeom.rotateX(Math.PI / 2); // facing down
    this.cloud = new Mesh(cloudGeom, this.cloudMat);
    this.cloud.renderOrder = LAYER.cloud;
    this.cloud.frustumCulled = false;
    scene.add(this.cloud);

    // The airport.
    const airport = buildAirport(ils.runwayCourseRad);
    airport.group.position.copy(onRunway(0, 0, 0, ils));
    scene.add(airport.group);

    // Sunlight and the light of the sky.
    this.hemi = new HemisphereLight(0xdde6ee, 0x5c5a48, 1.6);
    this.sun = new DirectionalLight(0xfff4e2, 1.9);
    this.sun.position.copy(SUN).multiplyScalar(1000);
    scene.add(this.hemi, this.sun, this.sun.target);

    // The lights.
    this.lightMat = new ShaderMaterial({
      vertexShader: LIGHT_VERTEX,
      fragmentShader: LIGHT_FRAGMENT,
      uniforms: { uFocal: { value: 400 }, uDpr: { value: 1 }, uVis: { value: 10_000 }, uGlow: { value: 0 } },
      transparent: true,
      blending: AdditiveBlending, // bright over the fog, as lights are
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const lights = this.points(airport.lights);
    airport.group.add(lights);
    this.papi = this.points(papiLights({ northM: 0, eastM: 0, heightFt: 0, headingDeg: 0, pitchDeg: 0, bankDeg: 0 }, ils));
    airport.group.add(this.papi);

    // Through the cloud: a grey wash over the view.
    this.inCloudMat = new MeshBasicMaterial({ color: new Color(C.overcast), transparent: true, depthTest: false, depthWrite: false, fog: false });
    this.inCloud = new Mesh(new PlaneGeometry(20, 20), this.inCloudMat);
    this.inCloud.position.set(0, 0, -1);
    this.inCloud.renderOrder = LAYER.inCloud;
    this.inCloud.frustumCulled = false;
    this.camera.add(this.inCloud);

    this.setWeather(this.weather);
  }

  private points(list: Light[]): Points {
    const pos = new Float32Array(list.length * 3);
    const tint = new Float32Array(list.length * 3);
    list.forEach(([a, r, colour], i) => {
      pos.set([a, 0.4, r], i * 3);
      const c = LIGHT_COLOUR[colour];
      tint.set([c.r, c.g, c.b], i * 3);
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("tint", new BufferAttribute(tint, 3));
    const p = new Points(g, this.lightMat);
    p.renderOrder = LAYER.lights;
    p.frustumCulled = false;
    return p;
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
    this.vis = vis;
    const overcast = weather.cloudBaseFt !== undefined;
    const horizon = vis < 5000 ? new Color(C.fog) : overcast ? mix(C.overcast, C.fog, 0.5) : new Color(C.skyHorizon);
    const fog = new FogExp2(0xffffff, 3 / vis);
    fog.color.copy(horizon);
    this.scene.fog = fog;
    const u = this.skyMat.uniforms;
    u.uHorizon.value.copy(horizon);
    u.uMid.value.copy(overcast ? new Color(C.overcast) : mix(C.skyHorizon, C.skyTop, 0.6));
    u.uTop.value.copy(overcast ? new Color(C.overcast) : new Color(C.skyTop));
    u.uMidAt.value = overcast ? 0.06 : 0.25;
    u.uSun.value = overcast ? 0 : 1;
    this.hemi.intensity = overcast ? 2.4 : 1.6;
    this.sun.intensity = overcast ? 0 : 1.9;
    this.cloud.visible = overcast;
    if (overcast) this.cloud.position.y = (weather.cloudBaseFt ?? 0) * FT + this.ils.thresholdElevation_m;
    this.lightMat.uniforms.uVis.value = vis;
    this.lightMat.uniforms.uGlow.value = 0.4 * Math.min(1, Math.max(0, 1 - vis / 3000));
  }

  // Draws the view for the pose, the nose pointing at `nose` (noseLine).
  render(pose: OutsidePose, nose: number) {
    const cam = this.camera;
    placeCamera(cam, this.w, this.h, nose, pose, this.ils);
    const snap = (v: number, s: number) => Math.round(v / s) * s;
    this.sky.position.copy(cam.position);
    this.ground.position.set(snap(cam.position.x, 1000), 0, snap(cam.position.z, 1000));
    this.cloud.position.x = snap(cam.position.x, CLOUD_TILE);
    this.cloud.position.z = snap(cam.position.z, CLOUD_TILE);
    const thick = cloudOf(pose, this.weather);
    this.inCloud.visible = thick > 0;
    this.inCloudMat.opacity = thick;
    const f = this.w / 2 / Math.tan((H_FOV_DEG / 2) * D2R);
    this.lightMat.uniforms.uFocal.value = f;
    this.lightMat.uniforms.uDpr.value = this.dpr;
    // The PAPI's colours, from where the eye is.
    const tint = this.papi.geometry.getAttribute("tint") as BufferAttribute;
    papiLights(pose, this.ils).forEach(([, , colour], i) => {
      const c = LIGHT_COLOUR[colour];
      tint.setXYZ(i, c.r, c.g, c.b);
    });
    tint.needsUpdate = true;
    this.renderer.render(this.scene, cam);
  }

  dispose() {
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
    this.renderer.forceContextLoss();
  }
}
