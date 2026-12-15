// The replay aircraft's landing gear in motion (15 Dec 2026, the user's,
// first made on the A321ceo, here on the A321neo's gear as the bake makes
// it): the main legs pushed up their sleeves by the shock absorbers, the
// tyres taking the first centimetres of it (the flight model's: flattened
// at their footprint, the sidewalls bulging there), and each gear's wheels
// turning from its own touchdown, the mains' first, the nose's as it comes
// down. Everything follows from the moment, so scrubbing or playing it
// again turns the wheels the same. The recording keeps the lower main
// leg's compression; in a bank the upper one's is less by how much higher
// its wheels are (`legTravel`).
//
// The nose leg is rigid, as in the flight model.
import { CylinderGeometry, Group, Mesh, type BufferGeometry, type Material } from "three";

import { noseWheelHeight } from "@/sim/aircraft/gear";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "@/sim/game/replay";

import { MAIN_LEFT, MAIN_LEFT_HUBS, MAIN_LEFT_TYRES, MAIN_RIGHT, MAIN_RIGHT_HUBS, MAIN_RIGHT_TYRES, NOSE_GEAR, NOSE_HUBS, NOSE_TYRES, WHEELS, type PackedPart } from "./a321.data";
import { finished, unpack, type Finishes } from "./a321Parts";
import { standing } from "./shapes";

const D2R = Math.PI / 180;
const GEAR = A320CEO_CFM56.landingGear!;
const TYRE_M = GEAR.strut.tyreM; // the travel the tyres take, before the oleos
const NOSE_DOWN_M = 0.015; // the nose wheels on the ground: this near it
const SPIN_UP_M = 4; // the first metres on the ground, in which the wheels come up to speed
// The sidewalls bulge below this much of the radius under the axle, out by
// this share of how far they are from the wheel's middle at the footprint.
const BULGE = { from: 0.69, by: 0.16 };

// The metres a wheel has turned through after rolling `m` on the ground:
// slower over the first few, as it spins up.
export function rolled(m: number): number {
  return m < SPIN_UP_M ? (m * m) / (2 * SPIN_UP_M) : m - SPIN_UP_M / 2;
}

// How far each gear's wheels have turned (m at their tread) at a moment of
// the track: from the main wheels' first frame on the ground, and from the
// first in which the nose wheels are down too.
export function wheelRoll({ frames }: { frames: readonly ReplayFrame[] }): (f: ReplayFrame) => { main: number; nose: number } {
  const main = frames.find((f) => f.wheels);
  const nose = frames.find((f) => f.wheels && noseWheelHeight(GEAR, f.h, f.pitch * D2R, f.bank * D2R) < NOSE_DOWN_M);
  const since = (touch: ReplayFrame | undefined, f: ReplayFrame) => (!touch || f.t <= touch.t ? 0 : rolled(Math.hypot(f.n - touch.n, f.e - touch.e)));
  return (f) => ({ main: since(main, f), nose: since(nose, f) });
}

// The tyres flattened by TYRE_M at their footprint, as a morph target: the
// floor TYRE_M over their lowest corner, the sidewalls bulging out from each
// wheel's middle. Their axle at [x, y], across and up.
export function squashable(tyres: BufferGeometry, [ax, ay]: number[], radius: number, offset: number): BufferGeometry {
  const p = tyres.getAttribute("position");
  const flat = p.clone();
  let floor = Infinity;
  for (let i = 0; i < p.count; i++) floor = Math.min(floor, p.getY(i));
  floor += TYRE_M;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const bulge = Math.max(0, (ay - y - BULGE.from * radius) / ((1 - BULGE.from) * radius));
    const middle = ax + Math.sign(x - ax) * offset;
    flat.setX(i, x + (x - middle) * bulge * BULGE.by);
    flat.setY(i, Math.max(y, floor));
  }
  tyres.morphAttributes.position = [flat];
  return tyres;
}

type Axle = { hub: Group; radius: number }; // the hubs, turned round the axle where the group stands

// Each main leg's compression (m: the left's, the right's) at a moment: the
// recorded one (the lower leg's, sim/aircraft/gear.ts) on the low side, less
// the height the bank puts between the two legs' wheels on the other.
export function legTravel(f: Pick<ReplayFrame, "strut" | "pitch" | "bank">): [left: number, right: number] {
  const strut = Math.max(0, f.strut);
  const up = Math.max(0, strut - 2 * GEAR.main.halfTrackM * Math.cos(f.pitch * D2R) * Math.abs(Math.sin(f.bank * D2R)));
  // Right wing down (bank +): the right leg is the lower.
  return f.bank > 0 ? [up, strut] : f.bank < 0 ? [strut, up] : [strut, strut];
}

// The turn of a wheel that has rolled `m` (forward: its top ahead, about −x).
const turned = (m: number, radius: number) => 0 - ((m / radius) % (2 * Math.PI));

export class ReplayGear {
  readonly object = new Group();
  readonly axles: Axle[] = []; // the mains' and the nose's
  readonly mains: { mount: Group; tyres: Mesh; axle: Axle }[] = []; // the left's, the right's
  readonly nose: Axle;
  private roll: (f: ReplayFrame) => { main: number; nose: number };

  constructor(track: { frames: readonly ReplayFrame[] }, finishes: Finishes, sleeve: Material) {
    this.roll = wheelRoll(track);
    // The hubs round their own axle: the group stands on it, the hubs in it.
    const hubs = (part: PackedPart, [x, y, z]: number[], radius: number): Axle => {
      const hub = new Group();
      hub.position.set(x, y, z);
      hub.add(finished(part, finishes, unpack(part).translate(-x, -y, -z)));
      this.axles.push({ hub, radius });
      return { hub, radius };
    };

    const legs = [
      [MAIN_LEFT, MAIN_LEFT_TYRES, MAIN_LEFT_HUBS, WHEELS.mainLeft, -1],
      [MAIN_RIGHT, MAIN_RIGHT_TYRES, MAIN_RIGHT_HUBS, WHEELS.mainRight, 1],
    ] as const;
    for (const [leg, tyrePart, hubPart, { axle, radius, offset }, s] of legs) {
      const mount = new Group();
      const tyres = finished(tyrePart, finishes, squashable(unpack(tyrePart), axle, radius, offset));
      const axleOf = hubs(hubPart, axle, radius);
      mount.add(finished(leg, finishes), tyres, axleOf.hub);
      this.mains.push({ mount, tyres, axle: axleOf });
      // The sleeve under the wing the leg slides up into.
      const into = standing(new Mesh(new CylinderGeometry(0.19, 0.19, 1.5, 12).translate(s * GEAR.main.halfTrackM, -0.45, GEAR.main.aftM), sleeve));
      this.object.add(mount, into);
    }

    const { axle, radius } = WHEELS.nose;
    this.nose = hubs(NOSE_HUBS, axle, radius);
    this.object.add(finished(NOSE_GEAR, finishes), finished(NOSE_TYRES, finishes), this.nose.hub);
  }

  set(f: ReplayFrame): void {
    this.object.visible = f.gear > 0.5;
    const travel = legTravel(f);
    const { main, nose } = this.roll(f);
    this.mains.forEach(({ mount, tyres, axle }, i) => {
      const flex = Math.min(travel[i], TYRE_M);
      mount.position.y = travel[i] - flex;
      tyres.morphTargetInfluences![0] = flex / TYRE_M;
      axle.hub.rotation.x = turned(main, axle.radius);
    });
    this.nose.hub.rotation.x = turned(nose, this.nose.radius);
  }
}
