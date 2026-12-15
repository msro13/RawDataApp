// The replay's aircraft: the user's A321neo (15 Dec 2026; assets/
// airbus-a321-271nx, in the place of their A321ceo of 11 Dec), baked by
// scripts/aircraft/bake.mjs into a321.data.ts. What moves in a landing: the
// main legs on their shock absorbers, the model's own flaps on their hinges
// and its fans, turning with the engines' N1 (15 Dec 2026, the user); the
// spoilers and the reversers' translating sleeves are added here where the
// model leaves room for them. Its livery is painted here too, from
// where each point of the skin is (`livery`): the user's burgundy one, no
// airline's, its title "A321" alone.
//
// Its origin is the flight model's centre of gravity, its nose along −z (y
// up, metres). The flight is the A320's, so the wheels stand where that
// profile has them (the main ones 1.4 m behind the origin, 3.0 m under it
// with the legs extended); the A321's longer fuselage reaches 21.6 m ahead
// of it and 22.9 m behind, its nose wheels 15.6 m ahead.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { abs, float, length, mix as blend, positionLocal, smoothstep, texture, vec2, vec3, vec4, vertexColor } from "three/tsl";
import { MeshLambertNodeMaterial, type Node } from "three/webgpu";

import { LIVERY } from "@/components/flightgame/theme";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "@/sim/game/replay";

import {
  BODY,
  FAN_AXES,
  FAN_LEFT,
  FAN_RIGHT,
  FLAP_HINGES,
  FLAP_LEFT_INNER,
  FLAP_LEFT_OUTER,
  FLAP_RIGHT_INNER,
  FLAP_RIGHT_OUTER,
  MAIN_LEFT,
  MAIN_RIGHT,
  NOSE_GEAR,
  TEXTURE_PNG,
  type PackedPart,
} from "./a321.data";
import { standing } from "./shapes";

const D2R = Math.PI / 180;
const MAIN = A320CEO_CFM56.landingGear!.main;
const GREY = "#9c9fa0"; // the model's wing
const PANEL = "#c3c9ce"; // a spoiler's, seen against it

export const NOSE_Z = -21.6; // the nose's tip and the tail's, m
export const TAIL_Z = 22.9;

// ---- The baked model ----

function bytes(base64: string): ArrayBuffer {
  const text = atob(base64);
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out.buffer;
}

// As floats: the GPU wants its corners in fours of bytes, which the packed
// ones are not.
export function unpack(part: PackedPart): BufferGeometry {
  const floats = (a: ArrayLike<number>, over: number) => Float32Array.from(a, (v) => v / over);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(floats(new Int16Array(bytes(part.pos)), 1000), 3));
  g.setAttribute("normal", new BufferAttribute(floats(new Int8Array(bytes(part.nor)), 127), 3));
  g.setAttribute("uv", new BufferAttribute(floats(new Uint16Array(bytes(part.uv)), 65535), 2));
  g.setAttribute("color", new BufferAttribute(floats(new Uint8Array(bytes(part.col)), 255), 3));
  g.setIndex(new BufferAttribute(new Uint16Array(bytes(part.index)), 1));
  return g;
}

async function paint(): Promise<Texture> {
  const t = await new TextureLoader().loadAsync(TEXTURE_PNG);
  t.colorSpace = SRGBColorSpace;
  t.flipY = false; // as glTF has it
  t.anisotropy = 4;
  return t;
}

// ---- The livery ----

// Where the skin is painted, in the model's metres (x right, y up, z aft),
// as the user's picture of 15 Dec 2026 has it. The fuselage (its crown 3.53
// m up, its belly 0.95 m down, 2.1 m to a side): white over a line that
// rises aft, from the belly behind the nose wheels to the crown at the fin's
// root; a silver band under it, then burgundy; a charcoal belly ahead of the
// wing, its aft edge running down to the belly behind it; behind the wing a
// silver stripe rising aft through the burgundy, as the sweep's echo.
const BODY_SIDE = 2.2; // m out: the fuselage, not the stabilisers
const SWEEP = { y: -0.45, z: -17, rise: 0.13, band: 0.5 }; // the white's lower edge: m up at z, its rise a metre aft
const ECHO = { below: 3.6, band: 0.35 }; // the stripe behind the wing: m under the sweep
const BELLY = { y: 0.3, z: 1, fall: 0.2 }; // the charcoal's top, and from z on its fall a metre aft
// The fin from above the cabin's roof (3.52 m up): burgundy, a white stripe
// rising aft from its root's leading edge to high on its trailing edge, a
// silver wedge under it, both from that one point.
const FIN = { halfWidth: 0.7, root: 3.6 };
const FIN_STRIPE = { z: 15.2, y: 3.6, white: 0.85, band: 0.45, silver: 0.45 }; // rises a metre aft
// The engines' nacelles round their axes (the model's left side stands 9 cm
// further out than its right: the axes are `mid` ± x), from behind the
// intake's lip to the cowl's end before the exhaust: burgundy over charcoal,
// a silver line between, rising aft.
const NACELLE = { mid: -0.047, x: 5.918, y: -0.622, inner: 0.97, r: 1.34, lip: -4.85, aft: -1.0, top: 0.5 };
const NACELLE_SPLIT = { y: -0.25, rise: 0.32, band: 0.2 }; // m over the axis at the lip, a metre aft
const SHARKLET = { x: 16.95, y: 1.95 };
// The title, "A321" alone (15 Dec 2026, the user: the picture's maker's
// name left out), in burgundy over the front windows (theirs 1.8 m up), its
// box's front end, length and foot (m), read the right way on both sides.
const TITLE = { text: "A321", front: -15.4, length: 3.6, foot: 2.0, height: 1.0, px: [512, 128] as const };
const BLUR = 0.02; // m: the edges a little soft, as paint seen from afar

// The title in white on black, as wide as TITLE's box over its height: a
// mask for the burgundy. Drawn on a canvas, as the replay runs where there is
// a document (a web view, the web).
export function titleMask(): Texture {
  const [w, h] = TITLE.px;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  // Capitals 0.6 m high (the font's are some 0.72 of its size), on a line
  // 0.15 m over the box's foot; narrower if the box is too short for them.
  const size = (0.6 / 0.72 / TITLE.height) * h;
  g.font = `bold ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const room = w * 0.92;
  const scale = Math.min(1, room / g.measureText(TITLE.text).width);
  g.translate(w / 2, h * (1 - 0.15 / TITLE.height));
  g.scale(scale, 1);
  g.fillText(TITLE.text, 0, 0);
  const t = new CanvasTexture(canvas);
  t.anisotropy = 4;
  return t;
}

// The texture's shade times the vertices' colour, as the model has it.
export function unpainted(map: Texture): Node<"vec4"> {
  return vec4(texture(map).rgb.mul(vertexColor().rgb), 1);
}

// The same, with the livery's colours over the skin's white (not a window, a
// door's line or the wing's grey). (TSL's `mix` is `blend` here: `mix` below
// is the flaps' edges'.)
export function livery(map: Texture, title: Texture): Node<"vec4"> {
  const linear = (hex: string) => {
    const c = new Color(hex); // linear, as the vertex colours
    return vec3(c.r, c.g, c.b);
  };
  const p = positionLocal;
  const at = (edge: number | Node<"float">) => (typeof edge === "number" ? float(edge) : edge);
  const above = (edge: number | Node<"float">, v: Node<"float">) => smoothstep(at(edge).sub(BLUR), at(edge).add(BLUR), v);
  const below = (edge: number | Node<"float">, v: Node<"float">) => float(1).sub(above(edge, v));
  const between = (lo: number | Node<"float">, hi: number | Node<"float">, v: Node<"float">) => above(lo, v).mul(below(hi, v));
  const tex = texture(map);
  const base = tex.rgb.mul(vertexColor().rgb);
  const shade = tex.r;
  const white = smoothstep(0.75, 0.85, shade);

  // The fuselage.
  const body = below(BODY_SIDE, abs(p.x)).mul(below(FIN.root, p.y)).mul(white);
  const sweep = p.z.sub(SWEEP.z).mul(SWEEP.rise).add(SWEEP.y); // the white's lower edge here
  const painted = body.mul(below(sweep, p.y));
  const sweepBand = body.mul(between(sweep.sub(SWEEP.band), sweep, p.y));
  const echo = sweep.sub(ECHO.below);
  const echoBand = body.mul(between(echo.sub(ECHO.band), echo, p.y));
  const bellyTop = float(BELLY.y).sub(p.z.sub(BELLY.z).max(0).mul(BELLY.fall));
  const belly = painted.mul(below(bellyTop, p.y)).mul(below(sweep.sub(SWEEP.band), p.y));

  // The fin.
  const fin = below(FIN.halfWidth, abs(p.x)).mul(above(FIN.root, p.y)).mul(white);
  const aft = p.z.sub(FIN_STRIPE.z);
  const stripeTop = aft.mul(FIN_STRIPE.white).add(FIN_STRIPE.y);
  const finWhite = between(stripeTop.sub(FIN_STRIPE.band), stripeTop, p.y);
  const finSilver = between(aft.mul(FIN_STRIPE.silver).add(FIN_STRIPE.y), stripeTop.sub(FIN_STRIPE.band), p.y);

  // The nacelles.
  const axis = length(vec2(abs(p.x.sub(NACELLE.mid)).sub(NACELLE.x), p.y.sub(NACELLE.y)));
  const nacelle = between(NACELLE.inner, NACELLE.r, axis).mul(between(NACELLE.lip, NACELLE.aft, p.z)).mul(below(NACELLE.top, p.y)).mul(white);
  const split = p.z.sub(NACELLE.lip).mul(NACELLE_SPLIT.rise).add(NACELLE.y + NACELLE_SPLIT.y);
  const cowlLow = nacelle.mul(below(split, p.y));
  const cowlBand = nacelle.mul(between(split, split.add(NACELLE_SPLIT.band), p.y));

  const sharklet = above(SHARKLET.x, abs(p.x)).mul(above(SHARKLET.y, p.y));

  // The title: its box seen from the side, the nose to the right on the
  // right side and to the left on the left.
  const along = p.z.sub(TITLE.front).div(TITLE.length);
  const u = blend(along, float(1).sub(along), above(0, p.x));
  const v = p.y.sub(TITLE.foot).div(TITLE.height);
  const lettering = texture(title, vec2(u, v)).r.mul(above(1.2, abs(p.x))).mul(below(FIN.root, p.y)).mul(white);

  const burgundy = linear(LIVERY.burgundy);
  const silver = linear(LIVERY.silver).mul(shade);
  const charcoal = linear(LIVERY.charcoal).mul(shade);
  let c = blend(base, burgundy.mul(shade), painted.max(fin).max(nacelle).max(lettering));
  c = blend(c, silver, sweepBand.max(echoBand).max(fin.mul(finSilver)).max(cowlBand));
  c = blend(c, charcoal, belly.max(cowlLow));
  c = blend(c, base, fin.mul(finWhite));
  c = blend(c, burgundy, sharklet);
  return vec4(c, 1);
}

// ---- What moves ----

// A panel hinged along a line from a to b (a to the left of b): its own z
// runs aft of the hinge, so turning it about x by + lowers it, by − raises
// it. From `ahead` m before the hinge, `thick` there, to an edge `deep` m
// behind it at each end.
function hinged(a: Vector3, b: Vector3, ahead: number, deep: [number, number], thick: number, material: Material): { hinge: Group; panel: Mesh } {
  const along = b.clone().sub(a);
  const w = along.length() / 2;
  const hinge = new Group();
  hinge.position.copy(a).add(b).multiplyScalar(0.5);
  hinge.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.normalize()));
  const g = new BoxGeometry(2 * w, thick, 1);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const aft = p.getZ(i) > 0;
    p.setZ(i, aft ? deep[p.getX(i) < 0 ? 0 : 1] : -ahead);
    if (aft) p.setY(i, p.getY(i) * 0.2);
  }
  g.computeVertexNormals();
  const panel = standing(new Mesh(g, material));
  hinge.add(panel);
  return { hinge, panel };
}

// Where the wing ends ahead of the right wing's flaps (the A321ceo's wing,
// which the neo keeps): the notches' edges (the inboard flap's, the outboard
// one's), the middle of the wing's thickness and its upper side there, and
// how deep the notch is. The spoilers lie along them.
type Edge = { x: number; y: number; top: number; z: number; deep: number };
const NOTCHES: [Edge, Edge][] = [
  [{ x: 2.1, y: 0.26, top: 0.82, z: 2.04, deep: 0.8 }, { x: 5.99, y: 0.73, top: 0.92, z: 2.12, deep: 0.7 }],
  [{ x: 6.05, y: 0.73, top: 0.92, z: 2.12, deep: 0.7 }, { x: 12.83, y: 1.42, top: 1.6, z: 4.59, deep: 0.52 }],
];
const SPOILERS = [[0.5, 0.95], [0.02, 0.24], [0.26, 0.48], [0.5, 0.72], [0.74, 0.96]]; // along the edges: the first the inboard one's
const SPOILER_DEEP = 0.8;
// The flaps run out of the wing on their tracks as they go down, to these
// at 15° and beyond (m, square to the hinge: aft, down).
const FLAP_RUN = { aft: 0.75, down: 0.22 };

// The LEAP's reversers: the cowl's aft part, a translating sleeve, slides
// back and bares the cascades. The nacelle's axis, and the sleeve's front
// and back with its radius at each (a little over the cowl's, m).
const ENGINE = { mid: NACELLE.mid, x: NACELLE.x, y: NACELLE.y };
const SLEEVE = { from: -2.45, to: -1.05, r: [1.25, 1.12] as const, travel: 0.65 };
const CASCADE = "#2b2f33";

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

const mix = (a: Edge, b: Edge, k: number): Edge => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  top: a.top + (b.top - a.top) * k,
  z: a.z + (b.z - a.z) * k,
  deep: a.deep + (b.deep - a.deep) * k,
});

// A flap of the model's on its hinge: the hinge from its leading edge's left
// end to its right one, the flap in the hinge's own axes (x along it, z aft
// square to it), so that turning it about x by + lowers its trailing edge.
function flap(part: PackedPart, [ax, ay, az, bx, by, bz]: number[], material: Material): { hinge: Group; panel: Mesh } {
  const a = new Vector3(ax, ay, az);
  const b = new Vector3(bx, by, bz);
  const hinge = new Group();
  hinge.position.copy(a).add(b).multiplyScalar(0.5);
  hinge.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), b.sub(a).normalize());
  hinge.updateMatrix();
  const panel = standing(new Mesh(unpack(part).applyMatrix4(hinge.matrix.clone().invert()), material));
  hinge.add(panel);
  return { hinge, panel };
}

// A ring round the nacelle's axis (along z), from z0 to z1, its radius r0 to r1.
function ring(z0: number, z1: number, r0: number, r1: number, material: Material): Mesh {
  // CylinderGeometry runs along y, its top (radiusTop) at +y: turned so that
  // +y goes to −z, the top is the front.
  const g = new CylinderGeometry(r0, r1, z1 - z0, 32, 1, true).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  return standing(new Mesh(g, material));
}

export class ReplayAircraft {
  static async create(): Promise<ReplayAircraft> {
    return new ReplayAircraft(await paint());
  }

  readonly object = new Group();
  readonly body: BufferGeometry;
  private gear = new Group();
  private legs: Mesh[] = []; // the main gear's legs and wheels
  private flaps: Mesh[] = [];
  private spoilers: Mesh[] = [];
  private sleeves: Mesh[] = [];
  private fans: Group[] = [];
  private cascades: Mesh[] = [];

  private constructor(map: Texture) {
    const o = this.object;
    const painted = new MeshLambertNodeMaterial({ side: DoubleSide });
    painted.colorNode = livery(map, titleMask());
    const plain = new MeshLambertNodeMaterial({ side: DoubleSide }); // the gear, in its own colours
    plain.colorNode = unpainted(map);
    const grey = new MeshLambertMaterial({ color: GREY, side: DoubleSide });
    const panel = new MeshLambertMaterial({ color: PANEL, side: DoubleSide });
    const cowl = new MeshLambertMaterial({ color: LIVERY.charcoal, side: DoubleSide }); // the sleeves, in the nacelles' aft paint
    const cascade = new MeshLambertMaterial({ color: CASCADE, side: DoubleSide });

    this.body = unpack(BODY);
    o.add(standing(new Mesh(this.body, painted)));

    // The gear: the nose's rigid, as in the flight model; the main legs
    // whole, pushed up by the touchdown into a sleeve under the wing.
    this.gear.add(standing(new Mesh(unpack(NOSE_GEAR), plain)));
    for (const [s, part] of [[-1, MAIN_LEFT], [1, MAIN_RIGHT]] as const) {
      const leg = standing(new Mesh(unpack(part), plain));
      this.legs.push(leg);
      this.gear.add(leg, standing(new Mesh(new CylinderGeometry(0.19, 0.19, 1.5, 12).translate(s * MAIN.halfTrackM, -0.45, MAIN.aftM), grey)));
    }
    o.add(this.gear);

    const flaps = [
      [FLAP_LEFT_INNER, FLAP_HINGES.flapLeftInner],
      [FLAP_LEFT_OUTER, FLAP_HINGES.flapLeftOuter],
      [FLAP_RIGHT_INNER, FLAP_HINGES.flapRightInner],
      [FLAP_RIGHT_OUTER, FLAP_HINGES.flapRightOuter],
    ] as const;
    for (const [part, hinge] of flaps) {
      const f = flap(part, hinge, painted);
      this.flaps.push(f.panel);
      o.add(f.hinge);
    }

    // Each fan round its own axis.
    for (const [part, [x, y]] of [[FAN_LEFT, FAN_AXES.fanLeft], [FAN_RIGHT, FAN_AXES.fanRight]] as const) {
      const fan = new Group();
      fan.position.set(x, y, 0);
      fan.add(standing(new Mesh(unpack(part).translate(-x, -y, 0), painted)));
      this.fans.push(fan);
      o.add(fan);
    }

    for (const s of [-1, 1]) {
      // The wing's right end to the right on both sides.
      const pair = (a: Edge, b: Edge, y: "y" | "top", dy = 0): [Vector3, Vector3] => {
        const [p, q] = [a, b].map((e) => new Vector3(s * e.x, e[y] + dy, e.z));
        return s > 0 ? [p, q] : [q, p];
      };
      SPOILERS.forEach(([from, to], i) => {
        const [a, b] = NOTCHES[i === 0 ? 0 : 1];
        const [p, q] = [mix(a, b, from), mix(a, b, to)].map((e) => ({ ...e, z: e.z - SPOILER_DEEP - 0.05 }));
        const f = hinged(...pair(p, q, "top", 0.03), 0, [SPOILER_DEEP, SPOILER_DEEP], 0.05, panel);
        this.spoilers.push(f.panel);
        o.add(f.hinge);
      });
      // The reversers: the sleeve over the cowl's aft part, the cascades
      // under its front, both seen only once the sleeve moves.
      const engine = new Group();
      engine.position.set(ENGINE.mid + s * ENGINE.x, ENGINE.y, 0);
      const sleeve = ring(SLEEVE.from, SLEEVE.to, SLEEVE.r[0], SLEEVE.r[1], cowl);
      const grid = ring(SLEEVE.from - 0.02, SLEEVE.from + SLEEVE.travel, SLEEVE.r[0] - 0.01, SLEEVE.r[0] - 0.03, cascade);
      this.sleeves.push(sleeve);
      this.cascades.push(grid);
      engine.add(sleeve, grid);
      o.add(engine);
    }
  }

  // The moment f, the fans turned by `turns` (fanSpin's).
  set(f: ReplayFrame, turns = 0): void {
    for (const fan of this.fans) fan.rotation.z = -2 * Math.PI * (turns % 1);
    this.gear.visible = f.gear > 0.5;
    for (const leg of this.legs) leg.position.y = f.strut;
    // CONF 1 to FULL: the ladder's six places, the flaps' angle at each.
    const ANGLE = [0, 0, 10, 15, 20, 35];
    const i = Math.min(4, Math.floor(f.conf));
    const deg = ANGLE[i] + (ANGLE[i + 1] - ANGLE[i]) * (f.conf - i);
    const out = Math.min(1, deg / 15); // they run aft first, under the wing
    for (const p of this.flaps) {
      p.position.set(0, -FLAP_RUN.down * out, FLAP_RUN.aft * out);
      p.rotation.x = deg * D2R;
    }
    for (const p of this.spoilers) {
      p.visible = f.spoilers > 0.01;
      p.rotation.x = -50 * f.spoilers * D2R;
    }
    for (const m of [...this.sleeves, ...this.cascades]) m.visible = f.rev > 0.01;
    for (const m of this.sleeves) m.position.z = SLEEVE.travel * f.rev;
  }
}

// The body seen from above, its triangles (x right, z aft, from the centre
// of gravity): what its shadow is painted from.
export function planTriangles(g: BufferGeometry): [x: number, z: number][][] {
  const p = g.getAttribute("position");
  const index = g.getIndex()!;
  const out: [number, number][][] = [];
  for (let i = 0; i < index.count; i += 3) out.push([0, 1, 2].map((c): [number, number] => [p.getX(index.getX(i + c)), p.getZ(index.getX(i + c))]));
  return out;
}
