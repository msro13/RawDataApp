// The Delta A350-900 USDZ has separate landing gear but a single fixed
// airframe, including the engines and wing surfaces.
import { DoubleSide, Group, Mesh, MeshLambertMaterial, SRGBColorSpace, TextureLoader } from "three";
import type { ReplayFrame } from "@/sim/game/replay";
import { unpack } from "./replayGeometry";
import { BODY, DOORS, MAIN, NOSE, PAINT, TYRES } from "./a350.data";
import { standing } from "./shapes";

export async function createA350() {
  const loader = new TextureLoader();
  const [paint, tyres] = await Promise.all([loader.loadAsync(PAINT), loader.loadAsync(TYRES)]);
  for (const map of [paint, tyres]) {
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
  }
  const object = new Group();
  const body = unpack(BODY, 500);
  object.add(standing(new Mesh(body, new MeshLambertMaterial({ map: paint, side: DoubleSide }))));
  const gear = new Group();
  const metal = new MeshLambertMaterial({ map: tyres, side: DoubleSide });
  const main = standing(new Mesh(unpack(MAIN, 500), metal));
  gear.add(main, standing(new Mesh(unpack(NOSE, 500), metal)),
    standing(new Mesh(unpack(DOORS, 500), new MeshLambertMaterial({ color: 0xbfc6ce, side: DoubleSide }))));
  object.add(gear);
  return {
    object, body,
    set(f: ReplayFrame) {
      gear.visible = f.gear > 0.5;
      main.position.y = f.strut;
    },
  };
}
