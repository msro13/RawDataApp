// Lufthansa A320 from a320_new.glb, packed by scripts/aircraft/bake-a320.py.
// Vueling's colours: liveries/vueling.data.ts, by scripts/aircraft/liveries.py.
// Points in the baked model are metres right, up and aft of the flight CG.
import { DoubleSide, Group, Mesh, MeshLambertMaterial, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import type { ReplayFrame } from "@/sim/game/replay";
import { maps, parts } from "./a320.data";
import * as vueling from "./liveries/vueling.data";
import { unpack, type PackedMesh } from "./replayGeometry";
import { standing } from "./shapes";

const DEG = Math.PI / 180;
const FLAP_ANGLES = [0, 0, 10, 15, 20, 35];

// The surface rotates about the line between its two leading corners.
// Always aim the axis to starboard, so positive angles lower either flap.
function hinged(part: PackedMesh, material: MeshLambertMaterial, a: Vector3, b: Vector3) {
  const panel = standing(new Mesh(unpack(part), material));
  const hinge = new Group();
  hinge.position.copy(a).lerp(b, 0.5);
  const direction = b.clone().sub(a).normalize();
  if (direction.x < 0) direction.negate();
  hinge.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), direction);
  hinge.updateMatrix();
  panel.geometry.applyMatrix4(hinge.matrix.clone().invert());
  hinge.add(panel);
  return { hinge, panel };
}

// The moving surfaces' leading corners on the right wing; the left's mirror them.
export const HINGES = {
  flapI: [[1.93, -0.03, 1.42], [6.38, 0.66, 1.55]],
  flapO: [[6.38, 0.66, 1.55], [13.17, 1.32, 3.92]],
  spoilerI: [[4.47, 0.49, 1.29], [6.18, 0.73, 1.29]],
  spoilerO: [[6.66, 0.82, 1.51], [13.04, 1.39, 3.67]],
};

export const A320_PAINTS = {
  lufthansa: maps,
  vueling: { ...maps, body: vueling.BODY, engine: vueling.ENGINE },
};

export async function createA320(livery: keyof typeof A320_PAINTS = "lufthansa") {
  const maps = A320_PAINTS[livery];
  const loader = new TextureLoader();
  const paint = async (url: string) => {
    const map = await loader.loadAsync(url);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return new MeshLambertMaterial({ map, side: DoubleSide });
  };
  const [skin, engine, tyres, detail] = await Promise.all([maps.body, maps.engine, maps.gear, maps.detail].map(paint));
  const object = new Group();
  const mesh = (part: PackedMesh, mat: MeshLambertMaterial) => standing(new Mesh(unpack(part), mat));
  const body = unpack(parts.body);
  const reversers = mesh(parts.reversers, engine);
  object.add(standing(new Mesh(body, skin)), mesh(parts.detail, detail), mesh(parts.engines, engine), reversers,
    mesh(parts.glass, new MeshLambertMaterial({ color: 0x243344, side: DoubleSide })));

  const gear = new Group();
  const main = mesh(parts.main, tyres);
  gear.add(main, mesh(parts.nose, tyres), mesh(parts.doors, detail), mesh(parts.covers, skin));
  object.add(gear);

  const fans = [parts.fanL, parts.fanR].map(part => {
    const fan = mesh(part, engine);
    fan.geometry.computeBoundingBox();
    fan.geometry.boundingBox!.getCenter(fan.position);
    fan.geometry.center();
    object.add(fan);
    return fan;
  });
  const flaps: Mesh[] = [];
  const spoilers: Mesh[] = [];
  const slats: Mesh[] = [];
  for (const side of [-1, 1]) {
    const left = side < 0;
    const line = (ends: number[][]) => ends.map(([x, y, z]) => new Vector3(side * x, y, z)) as [Vector3, Vector3];
    const inner = hinged(left ? parts.flapLI : parts.flapRI, skin, ...line(HINGES.flapI));
    const outer = hinged(left ? parts.flapLO : parts.flapRO, skin, ...line(HINGES.flapO));
    const inboard = hinged(left ? parts.spoilerLI : parts.spoilerRI, skin, ...line(HINGES.spoilerI));
    const outboard = hinged(left ? parts.spoilerLO : parts.spoilerRO, skin, ...line(HINGES.spoilerO));
    object.add(inner.hinge, outer.hinge, inboard.hinge, outboard.hinge);
    flaps.push(inner.panel, outer.panel);
    spoilers.push(inboard.panel, outboard.panel);
    slats.push(mesh(left ? parts.slatLI : parts.slatRI, skin), mesh(left ? parts.slatLO : parts.slatRO, skin));
  }
  object.add(...slats);

  return {
    object, body,
    set(f: ReplayFrame, turns: number) {
      gear.visible = f.gear > 0.5;
      main.position.y = f.strut;
      for (const fan of fans) fan.rotation.z = -2 * Math.PI * (turns % 1);
      const i = Math.min(4, Math.floor(f.conf));
      const angle = FLAP_ANGLES[i] + (FLAP_ANGLES[i + 1] - FLAP_ANGLES[i]) * (f.conf - i);
      const travel = Math.min(1, angle / 15);
      for (const panel of flaps) {
        panel.position.set(0, -0.18 * travel, 0.54 * travel);
        panel.rotation.x = angle * DEG;
      }
      for (const panel of slats) {
        const extension = Math.min(1, f.conf);
        panel.position.set(0, -0.08 * extension, -0.14 * extension);
      }
      for (const panel of spoilers) panel.rotation.x = -50 * DEG * f.spoilers;
      reversers.position.z = 0.55 * f.rev;
    },
  };
}
