// The airport the 3D windshield shows (decided 16 Nov 2026, the user: a
// Three.js prototype, the airport round the runway): the runway with its
// markings and its rubber, the taxiways, the apron with a few aircraft at
// the stands, the terminal, the tower, two hangars, a fuel farm, a cargo
// apron, the land round it and woods beyond; the towns, hills and the
// airport's small things round it in surroundings.ts. The runway's
// markings and lights are the 2D scene's (scene.ts), so the two agree.
// The detailed terminal and aircraft are shared with Home's still. In
// flight, three of the aircraft also taxi (../taxi.ts).
//
// Built in the runway's own axes (x along it from the threshold, z right
// of its centreline, y up), turned onto the runway's course; the flat
// things drawn in layers, those standing on them with the depth test
// (shapes.ts).
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CustomBlending,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  OneMinusSrcAlphaFactor,
  Quaternion,
  SphereGeometry,
  SrcAlphaFactor,
  Vector3,
  type Object3D,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { OUTSIDE as C } from "@/components/flightgame/theme";

import { LIGHTS, RUNWAY_QUADS, RWY_HALF, RWY_LEN, WIDE, type Light } from "../scene";
import { airbridges, airliners, controlTower, lightPosts, navigationLights, richAirlinerGeometry, signs, TAILS, terminal, type Sign } from "./buildings";
import { box, flat, lambert, layer, LAYER, rect, repeat, standing, strip, type P } from "./shapes";
import { WEB_ARRIVAL_STAND, WEB_DEPARTURE_STAND, WEB_NEAR_LINK, WEB_TAXI_R, webTraffic } from "../taxi";
import { inCountryside } from "../countryside";
import { byLake } from "../lake";
import { builtUp, surroundings, type Windsock } from "./surroundings";
import {
  apronTexture,
  asphaltTexture,
  canopyTexture,
  claddingTexture,
  concreteTexture,
  designatorTexture,
  rng,
  rubberTexture,
} from "./textures";

export { LAYER };

// ---- The plan: where things are, metres along the runway (a) and right
// of its centreline (r; the terminal side, left, is negative) ----

const TWY_R = WEB_TAXI_R; // the parallel taxiway's centreline
const TWY_HALF = 12;
const CONNECTORS = [WEB_NEAR_LINK, 850, 2400, 2990];
// A rapid exit, at 30° off the runway.
const RAPID: P[] = [
  [1350, -RWY_HALF],
  [1400, -RWY_HALF],
  [1690, TWY_R + TWY_HALF],
  [1640, TWY_R + TWY_HALF],
];
const APRON = rect(500, 1600, TWY_R - TWY_HALF, -420);
const HANGAR_APRON = rect(1760, 2010, TWY_R - TWY_HALF, -262);
const STANDS = [WEB_DEPARTURE_STAND, 735, 820, 905, 990, 1075, 1160, 1245, WEB_ARRIVAL_STAND];
const TERMINAL = { a0: 520, a1: 1580, r0: -470, r1: -430, h: 14 };
// The cargo apron past the fuel farm, its shed and its two freighters.
const CARGO_APRON = rect(2420, 2860, TWY_R - TWY_HALF, -335);
const CARGO_SHED = { a0: 2440, a1: 2790, r0: -420, r1: -345, h: 17 };
const FREIGHTERS = [2520, 2700];

// The runway's markings beyond the 2D scene's: the far end's threshold,
// touchdown zone and aiming point (for runway 27, turned round), and the
// side stripes.
function markings(): P[][] {
  const q: P[][] = [];
  for (const [a0, a1, r0, r1, kind] of RUNWAY_QUADS) {
    if (kind !== "marking") continue;
    q.push(rect(a0, a1, r0, r1));
    const centreline = r0 < 0 && r1 > 0; // the same dashes both ways
    if (!centreline) q.push(rect(RWY_LEN - a1, RWY_LEN - a0, -r1, -r0));
  }
  const s = 0.9 * WIDE;
  q.push(rect(0, RWY_LEN, -RWY_HALF + 1, -RWY_HALF + 1 + s), rect(0, RWY_LEN, RWY_HALF - 1 - s, RWY_HALF - 1));
  return q;
}

// The taxiways' yellow lines and the holding positions.
function yellowLines(): P[][] {
  const w = 0.3;
  const q: P[][] = [rect(-60, RWY_LEN + 60, TWY_R - w, TWY_R + w)];
  for (const c of CONNECTORS) {
    q.push(rect(c - w, c + w, TWY_R, -RWY_HALF));
    for (let k = 0; k < 4; k++) {
      const r = -RWY_HALF - 60 - k * 0.9;
      q.push(rect(c - 12, c + 12, r - 0.15, r + 0.15));
    }
  }
  // Along the rapid exit, and the stands' lead-in lines.
  const [x0, z0] = [(RAPID[0][0] + RAPID[1][0]) / 2, -RWY_HALF];
  const [x1, z1] = [(RAPID[2][0] + RAPID[3][0]) / 2, TWY_R];
  const len = Math.hypot(x1 - x0, z1 - z0);
  const [nx, nz] = [-(z1 - z0) / len, (x1 - x0) / len];
  q.push([
    [x0 - nx * w, z0 - nz * w],
    [x1 - nx * w, z1 - nz * w],
    [x1 + nx * w, z1 + nz * w],
    [x0 + nx * w, z0 + nz * w],
  ]);
  for (const a of STANDS) q.push(rect(a - w, a + w, -415, TWY_R));
  // The curved centre lines at the three turns used by taxi traffic.
  for (const { bends } of webTraffic) {
    for (const arc of bends) {
      for (let i = 1; i < arc.length; i++) q.push(strip(arc[i - 1], arc[i], w * 2));
    }
  }
  // The maintenance apron and its runway link.
  q.push(rect(560, 560.6, RWY_HALF, 287), rect(422, 685, 217.7, 218.3));
  for (let k = 0; k < 4; k++) q.push(rect(548, 572, 120 + k, 120 + k + 0.35));
  for (const a of [482, 640]) q.push(rect(a - w, a + w, 218, 269));
  return q;
}

// ---- Things standing on the ground ----

// An airliner of about the A320's size, its nose along −z (toward the
// terminal at the stands), on its wheels: white with grey engines, one
// geometry with vertex colours.
function airlinerGeometry(): BufferGeometry {
  const parts: [BufferGeometry, string][] = [];
  const white = "#e9ecef";
  const fus = new CylinderGeometry(1.98, 1.98, 30, 16, 1, true);
  fus.rotateX(Math.PI / 2);
  fus.translate(0, 3.4, 0);
  parts.push([fus, white]);
  const nose = new SphereGeometry(1.98, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  nose.rotateX(-Math.PI / 2);
  nose.scale(1, 1, 2.2);
  nose.translate(0, 3.4, -15);
  parts.push([nose, white]);
  const tail = new ConeGeometry(1.98, 7.5, 16, 1, true);
  tail.rotateX(Math.PI / 2);
  tail.translate(0, 3.9, 18.7);
  parts.push([tail, white]);
  const wing = new BoxGeometry(34, 0.35, 4.6);
  wing.translate(0, 2.5, 1.5);
  parts.push([wing, "#d6dadf"]);
  for (const x of [-5.75, 5.75]) {
    const eng = new CylinderGeometry(1.05, 0.95, 4.2, 12);
    eng.rotateX(Math.PI / 2);
    eng.translate(x, 1.55, -1.2);
    parts.push([eng, "#9aa1a8"]);
  }
  const fin = new BoxGeometry(0.35, 6, 4.4);
  fin.translate(0, 8.2, 16.5);
  parts.push([fin, "#2f5d8a"]);
  const stab = new BoxGeometry(12.5, 0.25, 2.8);
  stab.translate(0, 4.2, 17.4);
  parts.push([stab, "#d6dadf"]);
  const geoms = parts.map(([g, colour]) => {
    const gi = g.index ? g.toNonIndexed() : g;
    const c = new Color(colour);
    const n = gi.getAttribute("position").count;
    gi.setAttribute("color", new BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
    return gi;
  });
  return mergeGeometries(geoms)!;
}

// Woods: clusters of trees, conifers and broadleaves, kept off the airport,
// the approach, the towns, the roads and the hills.
function woods(): { trees: InstancedMesh[]; floors: P[][] } {
  const r = rng(77);
  const clear = (a: number, rr: number) =>
    (a > -1700 && a < RWY_LEN + 600 && rr > -700 && rr < 450) || (a < -1700 && a > -9000 && Math.abs(rr) < 300) || builtUp(a, rr) || inCountryside(a, rr);
  const spots: { a: number; r: number; h: number; w: number; conifer: boolean; shade: number }[] = [];
  // A wood clear of everything gets its floor, darker than the fields, so
  // it reads as a wood from the air and not as trees dotted about.
  const floors: P[][] = [];
  const edge = rng(78);
  for (let k = 0; k < 110; k++) {
    const ca = RWY_LEN / 2 + (r() - 0.5) * 16000;
    const cr = (r() - 0.5) * 16000;
    const radius = 60 + r() * 220;
    const n = Math.round(15 + r() * 55);
    const conifers = r() < 0.4;
    const round: P[] = Array.from({ length: 12 }, (_, i) => {
      const t = (i / 12) * Math.PI * 2;
      const d = radius * (0.8 + 0.25 * edge());
      return [ca + Math.cos(t) * d, cr + Math.sin(t) * d];
    });
    if (![[ca, cr] as P, ...round].some(([a, rr]) => clear(a, rr) || byLake(a, rr))) {
      round.forEach((corner, i) => floors.push([[ca, cr], corner, round[(i + 1) % round.length]]));
    }
    for (let i = 0; i < n; i++) {
      const t = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * radius;
      const a = ca + Math.cos(t) * d;
      const rr = cr + Math.sin(t) * d;
      if (clear(a, rr)) continue;
      const conifer = conifers ? r() < 0.85 : r() < 0.1;
      // Keep using the same random draws for all the other woods.
      const spot = { a, r: rr, h: 9 + r() * 10, w: 3 + r() * 3, conifer, shade: r() };
      if (!byLake(a, rr)) spots.push(spot);
    }
  }
  const make = (conifer: boolean) => {
    const list = spots.filter((s) => s.conifer === conifer);
    const g = conifer ? new ConeGeometry(1, 1, 7) : new IcosahedronGeometry(1, 1);
    g.translate(0, conifer ? 0.5 : 1, 0);
    const mat = new MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const mesh = new InstancedMesh(g, mat, list.length);
    const m = new Matrix4();
    const q = new Quaternion();
    const s = new Vector3();
    const p = new Vector3();
    const col = new Color();
    list.forEach((t, i) => {
      if (conifer) s.set(t.w, t.h, t.w);
      else s.set(t.w * 1.3, t.h * 0.42, t.w * 1.3);
      m.compose(p.set(t.a, 0, t.r), q, s);
      mesh.setMatrixAt(i, m);
      col.set(conifer ? "#2c4a2e" : "#3f5d32").multiplyScalar(0.8 + 0.4 * t.shade);
      mesh.setColorAt(i, col);
    });
    mesh.frustumCulled = false;
    return standing(mesh);
  };
  return { trees: [make(true), make(false)], floors };
}

// ---- The airport ----

export type Airport = {
  group: Group;
  lights: Light[]; // the lights that do not change (the PAPI does: Windshield3D)
  // The made-up airport's: its radar's aerial, turned as time goes by, and
  // its windsock, shown the wind.
  radar?: Object3D;
  windsock?: Windsock;
  moveTraffic?: (seconds: number) => void;
};

export type AirportOptions = {
  // The made-up airport round the runway (aprons, taxiways, buildings,
  // aircraft, woods): only where the real ground is not drawn (terrain.ts
  // shows the real airport from above).
  generic?: boolean;
  // The designators at the threshold and the far end, number then letter.
  ends?: [string, string];
  // The real airport's shapes over its picture (maleShapes: Velana's).
  site?: "male";
  // Home’s still uses a weathered apron and fixed aircraft.
  still?: boolean;
};

export function buildAirport(courseRad: number, { generic = true, ends = ["09", "27"], site, still = false }: AirportOptions = {}): Airport {
  const group = new Group();
  group.rotation.y = Math.PI / 2 - courseRad;

  const asphalt = asphaltTexture();
  const concrete = concreteTexture();

  // The paving, layer on layer.
  if (generic) {
    const apron = rect(APRON[0][0], APRON[1][0], APRON[0][1], TERMINAL.r1 - 1);
    // The east maintenance apron and its service road, as in Unity.
    group.add(layer(flat([rect(380, 720, 198, 300), rect(1360, 1470, 213, 260)]), lambert("#ffffff", concrete), LAYER.apron));
    group.add(layer(flat([rect(300, 1460, 410, 420), rect(714, 724, 295, 415), rect(1452, 1462, 250, 415)]), lambert("#ffffff", asphalt), LAYER.road));
    group.add(layer(flat([apron, HANGAR_APRON, CARGO_APRON, rect(300, 480, -520, -440)]), lambert("#ffffff", still ? apronTexture() : concrete), LAYER.apron));
    const taxi: P[][] = [rect(-60, RWY_LEN + 60, TWY_R - TWY_HALF, TWY_R + TWY_HALF), RAPID, rect(548, 572, RWY_HALF - 1, 198)];
    for (const c of CONNECTORS) taxi.push(rect(c - 12, c + 12, TWY_R, -RWY_HALF + 1));
    for (const a of STANDS) taxi.push(rect(a - 6, a + 6, -230, TWY_R));
    group.add(layer(flat(taxi), lambert("#c4c4c0", asphalt), LAYER.taxiway));
  }
  group.add(layer(flat([rect(0, RWY_LEN, -RWY_HALF, RWY_HALF)]), lambert("#ffffff", asphalt), LAYER.runway));

  // Rubber in both touchdown zones.
  const rubber = rubberTexture();
  const rubberMat = new MeshLambertMaterial({
    map: rubber,
    color: 0xffffff,
    blending: CustomBlending,
    blendSrc: SrcAlphaFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const rubberGeom = (a0: number, a1: number) => {
    const g = flat([rect(a0, a1, -12, 12)]);
    const uv = g.getAttribute("uv") as BufferAttribute;
    const pos = g.getAttribute("position") as BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getZ(i) + 12) / 24, (pos.getX(i) - a0) / (a1 - a0));
    return g;
  };
  group.add(layer(mergeGeometries([rubberGeom(140, 1100), rubberGeom(RWY_LEN - 1100, RWY_LEN - 140)])!, rubberMat, LAYER.rubber));

  // The markings: white paint, the designators, the taxiways' yellow.
  group.add(layer(flat(markings()), lambert(C.marking), LAYER.marking));
  const digits = (text: string, a0: number, a1: number, turned: boolean) => {
    const g = flat([rect(a0, a1, -8 * WIDE, 8 * WIDE)]);
    const uv = g.getAttribute("uv") as BufferAttribute;
    const pos = g.getAttribute("position") as BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const u = (pos.getZ(i) + 8 * WIDE) / (16 * WIDE);
      const v = (pos.getX(i) - a0) / (a1 - a0);
      uv.setXY(i, turned ? 1 - u : u, turned ? 1 - v : v);
    }
    const mat = new MeshLambertMaterial({ map: designatorTexture(text), color: new Color(C.marking), alphaTest: 0.3 });
    return layer(g, mat, LAYER.marking);
  };
  // The number, then its letter beyond it (26L: "L" past the "26"; the game's 35 and 17 have none).
  const end = (name: string, turned: boolean) => {
    const number = name.slice(0, 2);
    const letter = name.slice(2);
    const at = (a0: number, a1: number) => (turned ? [RWY_LEN - a1, RWY_LEN - a0] : [a0, a1]) as [number, number];
    group.add(digits(number, ...at(48, 66), turned));
    if (letter) group.add(digits(letter, ...at(70, 88), turned));
  };
  end(ends[0], false);
  end(ends[1], true);
  if (!generic) {
    if (site === "male") maleShapes(group, asphalt, concrete);
    return { group, lights: [...LIGHTS, ...farEndLights()] };
  }
  group.add(layer(flat(shoulders()), lambert("#a3a29b", asphalt), LAYER.apron - 0.5));
  const lines = apronMarkings();
  group.add(layer(flat([...yellowLines(), ...lines.yellow]), lambert("#d9b43a"), LAYER.marking));
  group.add(layer(flat(lines.red), lambert("#b8362e"), LAYER.marking));

  // The terminal, its roof, the tower, the hangars, a fuel farm, a fire
  // station, the cargo shed.
  const t = TERMINAL;
  const roof = lambert("#8d9296");
  const cladding = claddingTexture();
  // In flight the first stand has just pushed back, the last awaits an arrival.
  const parked = STANDS.slice(still ? 0 : 1, -1);
  const standR = t.r1 + 34;
  group.add(terminal(t, { cladding }));
  group.add(airbridges(parked, standR, t.r1));
  group.add(controlTower(1700, -470));
  group.add(lightPosts(MASTS, LAMPS));
  for (const mesh of signs(holdingSigns(ends))) group.add(mesh);

  for (const [a0, a1] of [
    [1780, 1880],
    [1900, 2000],
  ]) {
    const w = a1 - a0;
    const d = 75;
    const r1 = -270;
    const walls = lambert("#ffffff", repeat(cladding, w / 20, 1));
    const ends = lambert("#ffffff", repeat(cladding, d / 20, 1));
    const front = lambert("#a2aab0", repeat(cladding, w / 7, 1));
    group.add(standing(new Mesh(box(a0, a1, r1 - d, r1, 11), [ends, ends, roof, roof, front, walls])));
    // The arched roof: half a cylinder along the hangar, flattened.
    const arch = new CylinderGeometry(w / 2, w / 2, d, 24, 1, false, -Math.PI / 2, Math.PI);
    arch.rotateX(-Math.PI / 2);
    arch.scale(1, 0.28, 1);
    arch.translate((a0 + a1) / 2, 11, r1 - d / 2);
    group.add(standing(new Mesh(arch, lambert("#aab1b7"))));
  }
  const tanks = [0, 1, 2].map((k) => {
    const g = new CylinderGeometry(9, 9, 10, 20);
    g.translate(2250 + k * 26, 5, -330);
    return g;
  });
  group.add(standing(new Mesh(mergeGeometries(tanks)!, lambert("#e4e6e8"))));
  group.add(standing(new Mesh(box(1380, 1450, 260, 290, 8), lambert("#c7c2b8"))));
  group.add(standing(new Mesh(box(1395, 1440, 259.5, 260, 5), lambert("#b13a32"))));
  const shed = CARGO_SHED;
  const shedLong = lambert("#ffffff", repeat(cladding, (shed.a1 - shed.a0) / 20, 1));
  const shedShort = lambert("#ffffff", repeat(cladding, (shed.r1 - shed.r0) / 20, 1));
  group.add(standing(new Mesh(box(shed.a0, shed.a1, shed.r0, shed.r1, shed.h), [shedShort, shedShort, roof, roof, shedLong, shedLong])));

  // Parked and taxiing aircraft share instanced geometry. Only update
  // the traffic slots, keeping the last stand open until the arrival parks.
  const { body, tail } = richAirlinerGeometry();
  const at = parked.map((a) => new Matrix4().makeTranslation(a, 0, standR));
  for (const a of FREIGHTERS) at.push(new Matrix4().makeScale(1.3, 1.3, 1.3).setPosition(a, 0, shed.r1 + 52));
  for (const a of [482, 640]) at.push(new Matrix4().makeRotationY(Math.PI).setPosition(a, 0, 252));
  const firstMoving = at.length;
  if (!still) at.push(...webTraffic.map(() => new Matrix4()));
  const colours = parked.map((_, i) => TAILS[i % TAILS.length]);
  colours.push("#d6d9dc", "#f2a900", "#286592", "#d05e21", "#bd2a39", "#127471", "#365798");
  const fleet = airliners(at, body, tail, colours);
  group.add(...fleet);
  const navLights = still ? null : navigationLights(webTraffic.length);
  if (navLights) group.add(navLights);
  const moveTraffic = (seconds: number) => {
    webTraffic.forEach((route, i) => {
      const { a, r, heading } = route.at(seconds);
      const slot = firstMoving + i;
      const m = at[slot].makeRotationY(-heading - Math.PI / 2).setPosition(a, 0, r);
      for (const mesh of fleet) mesh.setMatrixAt(slot, m);
      navLights?.setMatrixAt(i, m);
    });
    for (const mesh of fleet) mesh.instanceMatrix.needsUpdate = true;
    if (navLights) navLights.instanceMatrix.needsUpdate = true;
  };
  if (!still) moveTraffic(0);

  const wood = woods();
  group.add(layer(flat(wood.floors, 64), lambert("#ffffff", canopyTexture()), LAYER.woods));
  for (const tr of wood.trees) group.add(tr);

  // The towns, the city, the roads, the car park and the airport's small
  // things (surroundings.ts).
  const around = surroundings(courseRad, {
    asphalt,
    stands: parked,
    standR,
    connectors: CONNECTORS,
    holdingSigns: false,
  });
  group.add(around.group);

  const lights = [...LIGHTS, ...farEndLights(), ...(still ? taxiwayLights() : [])];
  return { group, lights, radar: around.radar, windsock: around.windsock, moveTraffic: still ? undefined : moveTraffic };
}

// ---- The taxiways and apron ----

// The floodlight masts: at the head of the stands between the airbridges
// and on the apron's front, clear of the aircraft and the taxiway's
// wingtips; on the cargo apron by its shed.
const MASTS: { a: number; r: number; facing: 1 | -1 }[] = [
  ...[560, 694, 864, 1034, 1204, 1500].map((a) => ({ a, r: TERMINAL.r1 + 6, facing: 1 as const })),
  ...[560, 694, 864, 1034, 1204, 1500].map((a) => ({ a, r: -262, facing: -1 as const })),
  ...[2440, 2610, 2790].map((a) => ({ a, r: CARGO_SHED.r1 + 10, facing: 1 as const })),
];
// The lamp posts along the forecourt's road and over the car park
// (surroundings.ts's).
const LAMPS: [number, number][] = [
  ...Array.from({ length: 19 }, (_, k): [number, number] => [650 + 45 * k, -513]),
  ...Array.from({ length: 12 }, (_, k): [number, number] => [670 + 60 * k, -540]),
  ...Array.from({ length: 12 }, (_, k): [number, number] => [670 + 60 * k, -568]),
];

// The shoulders, 7.5 m paved either side of the parallel taxiway where no
// apron meets it, and along the links to the runway.
function shoulders(): P[][] {
  const w = 7.5;
  const q: P[][] = [rect(-60, RWY_LEN + 60, TWY_R + TWY_HALF, TWY_R + TWY_HALF + w)];
  let from = -60;
  for (const [a0, a1] of [
    [APRON[0][0], APRON[1][0]],
    [HANGAR_APRON[0][0], HANGAR_APRON[1][0]],
    [CARGO_APRON[0][0], CARGO_APRON[1][0]],
  ]) {
    q.push(rect(from, a0, TWY_R - TWY_HALF - w, TWY_R - TWY_HALF));
    from = a1;
  }
  q.push(rect(from, RWY_LEN + 60, TWY_R - TWY_HALF - w, TWY_R - TWY_HALF));
  for (const c of CONNECTORS) q.push(rect(c - 12 - w, c + 12 + w, TWY_R + TWY_HALF, -RWY_HALF - 2));
  return q;
}

// The apron's lines: its taxilane's centreline behind the aircraft and a
// stop bar at each stand's nose wheel (yellow); round each stand the line
// that keeps the vehicles clear of the aircraft (red).
function apronMarkings(): { yellow: P[][]; red: P[][] } {
  const w = 0.2;
  const yellow: P[][] = [rect(APRON[0][0] + 10, APRON[1][0] - 10, -330 - w, -330 + w)];
  const red: P[][] = [];
  for (const a of STANDS) {
    yellow.push(rect(a - 2, a + 2, -408 - w, -408 + w));
    const [a0, a1, r0, r1] = [a - 25, a + 25, TERMINAL.r1 + 3, -362];
    red.push(rect(a0, a1, r0 - w, r0 + w), rect(a0, a1, r1 - w, r1 + w), rect(a0 - w, a0 + w, r0, r1), rect(a1 - w, a1 + w, r0, r1));
  }
  return { yellow, red };
}

// The taxiways' lights: blue along their edges every 30 m (none where an
// apron meets them), green down the links' and the rapid exit's
// centrelines every 15 m.
export function taxiwayLights(): Light[] {
  const l: Light[] = [];
  const near = (a: number, list: number[], d: number) => list.some((c) => Math.abs(a - c) < d);
  const aprons = [APRON, HANGAR_APRON, CARGO_APRON].map((p) => [p[0][0], p[1][0]]);
  const rapid = [RAPID[0][0] - 10, RAPID[2][0] + 10];
  for (let a = -60; a <= RWY_LEN + 60; a += 30) {
    if (!near(a, CONNECTORS, 16) && !(a > rapid[0] && a < rapid[1])) l.push([a, TWY_R + TWY_HALF + 1, "blue"]);
    if (!aprons.some(([a0, a1]) => a > a0 - 8 && a < a1 + 8)) l.push([a, TWY_R - TWY_HALF - 1, "blue"]);
  }
  for (const c of CONNECTORS) {
    for (let r = TWY_R + TWY_HALF + 6; r < -RWY_HALF - 6; r += 25) l.push([c - 13, r, "blue"], [c + 13, r, "blue"]);
    for (let r = TWY_R + 8; r < -RWY_HALF + 10; r += 15) l.push([c, r, "green"]);
  }
  const [x0, z0] = [(RAPID[0][0] + RAPID[1][0]) / 2, -RWY_HALF + 8];
  const [x1, z1] = [(RAPID[2][0] + RAPID[3][0]) / 2, TWY_R];
  const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 15);
  for (let k = 0; k <= n; k++) l.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n, "green"]);
  return l;
}

// The signs at each link's holding point, on its left as an aircraft
// comes toward the runway: the runway's, red (the far end's number first,
// to the left), and the link's name, A1 to A4 from the threshold.
function holdingSigns(ends: [string, string]): Sign[] {
  const list: Sign[] = [];
  CONNECTORS.forEach((c, i) => {
    const r = -RWY_HALF - 64;
    list.push({ a: c + 17, r, text: `${ends[1]}-${ends[0]}`, kind: "runway" });
    list.push({ a: c + 21.2, r, text: `A${i + 1}`, kind: "location" });
  });
  return list;
}

// The red lights across the far end, besides the 2D scene's.
function farEndLights(): Light[] {
  const lights: Light[] = [];
  for (let r = -RWY_HALF; r <= RWY_HALF + 0.1; r += 3 * WIDE) lights.push([RWY_LEN, r, "red"]);
  return lights;
}

// ---- Malé's Velana (VRMM), round runway 36 ----

// Its shapes over the satellite's picture (decided 21 Nov 2026, the user:
// "as similar as possible" to their pictures of it; the picture is soft at
// 10 m a pixel, so the paving and the buildings are drawn sharp over it).
// Measured from the user's pictures (the runway's 60 m for the scale), in
// the runway's axes: a metres north of 36's threshold, r metres east of the
// centreline (the terminal side, west, negative). Approximate, to a few
// metres.
const MALE = {
  // The old runway, now the parallel taxiway, 180 m west; its links.
  taxiway: { r: -180, half: 20, a0: -420, a1: 3310 },
  connectors: [-265, 15, 395, 830, 1215, 1630, 2060, 2480, 2900, 3100],
  // The main apron before the terminal, and the cargo apron north of it.
  aprons: [rect(-280, 440, -370, -205), rect(440, 1000, -310, -205), rect(-75, 215, 160, 300)],
  // The east apron's link and the east taxiway's.
  eastTaxi: [rect(-38, -12, RWY_HALF - 1, 160), rect(225, 830, 90, 110), rect(810, 832, RWY_HALF - 1, 110)],
  // Buildings: a0, a1, r0, r1, height, colour.
  buildings: [
    [-235, 165, -460, -370, 20, "#5d6f80"], // the terminal, its long grey roof
    [165, 355, -445, -375, 10, "#4f78b8"], // the old terminal's blue roofs
    [845, 930, -370, -310, 18, "#d9dde2"], // the hangar
    [405, 475, 265, 345, 8, "#eef0f2"], // the seaplane terminal
    [805, 875, 110, 165, 8, "#e6e8ea"], // the building on the east jetty
    [1300, 1340, -410, -380, 30, "#d5d7d9"], // the tower
  ] as const,
  // Fuel tanks: a, r, radius.
  tanks: [
    [1100, -330, 12],
    [1070, -330, 12],
    [1040, -330, 12],
    [675, -355, 10],
    [675, -325, 10],
    [675, -295, 10],
    [645, -355, 10],
    [645, -325, 10],
    [615, -340, 10],
  ] as const,
  // The seaplane jetties: piers across, a spine along (a0, a1, r0, r1).
  jetties: [rect(622, 626, 165, 365), rect(542, 546, 165, 365), rect(472, 476, 165, 265), rect(472, 625, 263, 267), rect(472, 625, 333, 337)],
  // Airliners at the stands: a, r, heading (radians from north, the nose).
  stands: [
    [125, -315, -Math.PI / 2],
    [55, -315, -Math.PI / 2],
    [-15, -315, -Math.PI / 2],
    [-85, -315, -Math.PI / 2],
    [-155, -315, -Math.PI / 2],
    [-225, -315, -Math.PI / 2],
    [155, 235, Math.PI / 2],
    [95, 235, Math.PI / 2],
    [35, 235, Math.PI / 2],
    [-25, 235, Math.PI / 2],
  ] as const,
};

function maleShapes(group: Group, asphalt: Texture, concrete: Texture) {
  const M = MALE;
  group.add(layer(flat(M.aprons), lambert("#ffffff", concrete), LAYER.apron));
  // The runway before the displaced threshold, to the blast pad.
  const taxi: P[][] = [rect(M.taxiway.a0, M.taxiway.a1, M.taxiway.r - M.taxiway.half, M.taxiway.r + M.taxiway.half), ...M.eastTaxi];
  for (const c of M.connectors) taxi.push(rect(c - 13, c + 13, M.taxiway.r, -RWY_HALF + 1));
  taxi.push(rect(-290, 0, -RWY_HALF, RWY_HALF));
  group.add(layer(flat(taxi), lambert("#c4c4c0", asphalt), LAYER.taxiway));
  // The displaced threshold's arrows, and the taxiways' yellow lines.
  const arrows: P[][] = [];
  for (let a = -250; a < -20; a += 60) arrows.push(rect(a, a + 25, -0.45, 0.45), [[a + 25, -3], [a + 33, 0], [a + 25, 3]]);
  group.add(layer(flat(arrows), lambert(C.marking), LAYER.marking));
  const yl: P[][] = [rect(M.taxiway.a0, M.taxiway.a1, M.taxiway.r - 0.3, M.taxiway.r + 0.3)];
  for (const c of M.connectors) yl.push(rect(c - 0.3, c + 0.3, M.taxiway.r, -RWY_HALF));
  group.add(layer(flat(yl), lambert("#d9b43a"), LAYER.marking));

  for (const [a0, a1, r0, r1, h, colour] of M.buildings) group.add(standing(new Mesh(box(a0, a1, r0, r1, h), lambert(colour))));
  const tanks = M.tanks.map(([a, r, radius]) => {
    const g = new CylinderGeometry(radius, radius, 12, 20);
    g.translate(a, 6, r);
    return g;
  });
  group.add(standing(new Mesh(mergeGeometries(tanks)!, lambert("#eceef0"))));
  group.add(standing(new Mesh(mergeGeometries(M.jetties.map(([[a0, r0], , [a1, r1]]) => box(Math.min(a0, a1), Math.max(a0, a1), Math.min(r0, r1), Math.max(r0, r1), 1.2)))!, lambert("#d8d2c4"))));

  // The airliners, noses to the terminals (the geometry's nose along −z).
  const fleet = new InstancedMesh(airlinerGeometry(), new MeshLambertMaterial({ vertexColors: true }), M.stands.length);
  const m = new Matrix4();
  const q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  M.stands.forEach(([a, r, heading], i) => {
    // In the runway's axes x is along (north), z right (east): a nose
    // `heading` from north points along (cos, sin); −z must turn onto it.
    q.setFromAxisAngle(new Vector3(0, 1, 0), -heading - Math.PI / 2);
    m.compose(new Vector3(a, 0, r), q, one);
    fleet.setMatrixAt(i, m);
  });
  group.add(standing(fleet));
}
