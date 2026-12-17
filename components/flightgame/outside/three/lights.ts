// The windshield's lights in 3D: each a point a few pixels across, as
// bright as the 2D scene draws it (lightShown over 1.5 times the
// visibility), glowing in fog, added to the view (bright over the fog, as
// lights are).
//
// WebGPU draws points a pixel across only, so each light is a small square
// facing the eye, all of a list drawn at once (an instanced sprite, its
// place and colour per instance), sized and shaded in TSL as the WebGL
// version's point shader did.
import { AdditiveBlending, Color, InstancedBufferAttribute, PointsNodeMaterial, Sprite } from "three/webgpu";
import {
  clamp,
  exp,
  float,
  instancedBufferAttribute,
  instancedDynamicBufferAttribute,
  max,
  modelViewMatrix,
  pow,
  select,
  smoothstep,
  uniform,
  uv,
  varying,
  vec4,
} from "three/tsl";

import { OUTSIDE as C } from "@/components/flightgame/theme";

import type { Light, LightColour } from "../scene";
import { LAYER } from "./airport";

export const LIGHT_COLOUR: Record<LightColour, Color> = {
  white: new Color(C.lightWhite),
  green: new Color(C.lightGreen),
  red: new Color(C.lightRed),
  blue: new Color(C.lightBlue),
};

// Shared by every list of lights: the focal length (px), the pixel ratio,
// the visibility (m) and the glow in fog (0 to 0.4).
export function lightUniforms() {
  return { focal: uniform(400), dpr: uniform(1), vis: uniform(10_000), glow: uniform(0) };
}
export type LightUniforms = ReturnType<typeof lightUniforms>;

// lightShown: from nothing at 5 % left to full at all of it, by the
// display's gamma (scene.ts).
const LIM = Math.pow(0.05, 1 / 2.2);

export class LightPoints {
  readonly sprite: Sprite;
  private tint: InstancedBufferAttribute;

  // `list` in the runway's axes (a along, r right; 0.4 m up); `dynamic`
  // when the colours change (the PAPI: setColours).
  constructor(list: Light[], u: LightUniforms, dynamic = false, inset = false) {
    const pos = new InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
    this.tint = new InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
    list.forEach(([a, r, colour], i) => {
      pos.setXYZ(i, a, 0.4, r);
      const c = LIGHT_COLOUR[colour];
      this.tint.setXYZ(i, c.r, c.g, c.b);
    });
    const at = instancedBufferAttribute<"vec3">(pos, "vec3");
    const tint = dynamic ? instancedDynamicBufferAttribute<"vec3">(this.tint, "vec3") : instancedBufferAttribute<"vec3">(this.tint, "vec3");

    const glowing = u.glow.greaterThan(0);
    const d = modelViewMatrix.mul(vec4(at, 1)).xyz.length();
    const s = clamp(u.focal.mul(0.22).div(d), 0.5, 2.2);
    // Across, in device pixels: the core, three times it to glow in fog,
    // and a pixel and a half besides.
    const across = s.mul(2).mul(select(glowing, 3, 1)).mul(u.dpr).add(1.5);
    const core = varying(s.mul(2).mul(u.dpr).div(across));
    const shown = varying(max(pow(exp(d.mul(-3).div(u.vis.mul(1.5))), 1 / 2.2).sub(LIM).div(1 - LIM), 0));

    const r = uv().sub(0.5).length().mul(2);
    const lit = smoothstep(core.mul(0.8), core.mul(1.15), r).oneMinus();
    const halo = select(glowing, pow(max(r.oneMinus(), 0), 1.6).mul(u.glow).mul(1.3), 0);
    // Sub-pixel rows of inset lights merge on phone screens. Reduce their
    // combined energy so the threshold colours and PAPI stay distinct.
    const intensity = inset ? clamp(u.focal.div(1700), 0.12, 0.72) : dynamic ? float(1) : select(glowing, clamp(u.focal.div(1150), 0.34, 1), 1);
    const a = max(lit.mul(select(glowing, 1, 0.85)), halo).mul(shown).mul(intensity);

    const mat = new PointsNodeMaterial({
      transparent: true,
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      fog: false,
      sizeAttenuation: false,
    });
    mat.alphaToCoverage = false;
    mat.positionNode = at;
    mat.sizeNode = across.div(u.dpr); // in points: the renderer multiplies by its pixel ratio
    mat.colorNode = varying(tint).mul(a);
    mat.opacityNode = float(1);

    this.sprite = new Sprite(mat);
    this.sprite.count = list.length;
    this.sprite.renderOrder = LAYER.lights;
    this.sprite.frustumCulled = false;
  }

  setColours(colours: LightColour[]) {
    colours.forEach((colour, i) => {
      const c = LIGHT_COLOUR[colour];
      this.tint.setXYZ(i, c.r, c.g, c.b);
    });
    this.tint.needsUpdate = true;
  }
}
