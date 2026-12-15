// The replay's aircraft (components/flightgame/outside/three/a321.ts): the
// baked model stands on the flight model's wheels, its nose ahead; each
// triangle has its finish (a321Paint.ts); the tyres squash and the wheels
// turn from their own touchdowns (a321Gear.ts).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Box3, MeshBasicMaterial, Vector3 } from "three";

import { A320CEO_CFM56 } from "../../sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "../../sim/game/replay";
import { fanSpin, NOSE_Z, TAIL_Z, unpack } from "../flightgame/outside/three/a321";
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
  MAIN_LEFT_HUBS,
  MAIN_LEFT_TYRES,
  MAIN_RIGHT,
  MAIN_RIGHT_HUBS,
  MAIN_RIGHT_TYRES,
  NOSE_GEAR,
  NOSE_HUBS,
  NOSE_TYRES,
  WHEELS,
  type Finish,
} from "../flightgame/outside/three/a321.data";
import { legTravel, ReplayGear, rolled, wheelRoll } from "../flightgame/outside/three/a321Gear";
import type { Finishes } from "../flightgame/outside/three/a321Parts";

const { main, nose, strut } = A320CEO_CFM56.landingGear!;
const ALL = { BODY, NOSE_GEAR, NOSE_TYRES, NOSE_HUBS, MAIN_LEFT, MAIN_LEFT_TYRES, MAIN_LEFT_HUBS, MAIN_RIGHT, MAIN_RIGHT_TYRES, MAIN_RIGHT_HUBS, FLAP_LEFT_INNER, FLAP_LEFT_OUTER, FLAP_RIGHT_INNER, FLAP_RIGHT_OUTER, FAN_LEFT, FAN_RIGHT };
const finishesOf = (part: typeof BODY) => part.groups.map((g) => g.finish);
const D2R = Math.PI / 180;
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const boxOf = (part: typeof BODY, below = Infinity) => {
  const p = unpack(part).getAttribute("position");
  const box = new Box3();
  for (let i = 0; i < p.count; i++) if (p.getY(i) < below) box.expandByPoint(new Vector3(p.getX(i), p.getY(i), p.getZ(i)));
  return box;
};

// A touchdown at 68 m/s: the mains on at 0 s, the nose down from 2 s.
const frame = (t: number): ReplayFrame => ({
  t,
  n: 68 * t,
  e: 0,
  h: t >= 2 ? nose.belowM : 3.1,
  hdg: 0,
  pitch: t >= 2 ? 0 : 4,
  bank: 0,
  strut: t > 0 ? strut.staticM : 0,
  gear: 1,
  conf: 5,
  spoilers: 0,
  rev: 0,
  n1: 0.2,
  wheels: t >= 0,
  raFt: 0,
  kt: 130,
  fpm: 0,
});
const track = { frames: [-1, 0, 1, 2, 3].map(frame) };
const plain = new MeshBasicMaterial();
const gear = new ReplayGear(track, new Proxy({}, { get: () => plain }) as Finishes, plain);

describe("the replay's aircraft", () => {
  it("has its main wheels where the flight model's touch, the legs extended", () => {
    for (const [s, part, hubs, { axle, radius }] of [[-1, MAIN_LEFT_TYRES, MAIN_LEFT_HUBS, WHEELS.mainLeft], [1, MAIN_RIGHT_TYRES, MAIN_RIGHT_HUBS, WHEELS.mainRight]] as const) {
      const { min, max } = boxOf(part);
      near(min.y, -main.belowM, 0.01, "their foot");
      near((min.z + max.z) / 2, main.aftM, 0.02, "their axle");
      near((min.x + max.x) / 2, s * main.halfTrackM, 0.02, "their track");
      assert.ok(max.x - min.x > 0.7, "two wheels side by side");
      // Round their axle, the hubs inside them.
      near(axle[1] - radius, min.y, 0.01, "the axle's height");
      near((min.z + max.z) / 2, axle[2], 0.01, "the axle along");
      near((min.x + max.x) / 2, axle[0], 0.01, "the axle across");
      const hub = boxOf(hubs);
      assert.ok(hub.min.y > min.y && hub.max.y < max.y, "the hubs within the tyres");
    }
  });

  it("has its nose wheels at the flight model's height", () => {
    const { min } = boxOf(NOSE_TYRES);
    near(min.y, -nose.belowM, 0.01, "their foot");
    near(WHEELS.nose.axle[1] - WHEELS.nose.radius, min.y, 0.01, "the axle's height");
    assert.ok(boxOf(NOSE_GEAR).min.y > min.y, "the leg above the tyres' foot");
  });

  it("takes the shock absorbers' first travel in the tyres, then in the legs", () => {
    const round = boxOf(MAIN_LEFT_TYRES);
    // How far the round tyres' footprint reaches from each wheel's middle.
    const footprint = (() => {
      const { axle, offset, radius } = WHEELS.mainLeft;
      const p = unpack(MAIN_LEFT_TYRES).getAttribute("position");
      let most = -Infinity;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < axle[1] - 0.9 * radius) most = Math.max(most, Math.abs(Math.abs(p.getX(i) - axle[0]) - offset));
      return most;
    })();
    for (const travel of [0, strut.tyreM / 2, strut.tyreM, strut.staticM, strut.strokeM]) {
      gear.set({ ...frame(1), strut: travel });
      gear.object.updateMatrixWorld();
      for (const [side, { mount, tyres }] of gear.mains.entries()) {
        const { min, max } = new Box3().setFromObject(tyres, true);
        near(min.y, round.min.y + travel, 1e-4, "the tyres' footprint, up by the travel");
        near(max.y - min.y, round.max.y - round.min.y - Math.min(travel, strut.tyreM), 1e-4, "their height, squashed");
        near(mount.position.y, Math.max(0, travel - strut.tyreM), 1e-9, "the leg's travel");
        // The sidewalls at the footprint bulge out from each wheel's middle,
        // more the more the tyre is squashed; the round tyre unchanged.
        const { axle, offset, radius } = side === 0 ? WHEELS.mainLeft : WHEELS.mainRight;
        const p = new Vector3();
        let bulge = -Infinity;
        for (let i = 0; i < tyres.geometry.getAttribute("position").count; i++) {
          tyres.getVertexPosition(i, p);
          if (p.y < axle[1] - 0.9 * radius + Math.min(travel, strut.tyreM)) bulge = Math.max(bulge, Math.abs(Math.abs(p.x - axle[0]) - offset));
        }
        if (travel === 0) near(bulge, footprint, 1e-6, "round, no bulge");
        else assert.ok(bulge > footprint + 0.01 * Math.min(travel, strut.tyreM) / strut.tyreM, `bulging out: ${bulge} m from the wheel's middle, round ${footprint}`);
      }
    }
  });

  it("squashes only the lower main tyres in a bank, the upper ones as their legs reach the ground", () => {
    const touch = { strut: 0.03, pitch: 5, bank: 2 };
    const [left, right] = legTravel(touch);
    near(right, 0.03, 1e-12, "the lower leg, right wing down, takes the recorded travel");
    near(left, 0, 1e-12, "the upper one still in the air");
    assert.deepEqual(legTravel({ ...touch, bank: -2 }), [right, left], "the other way round in a left bank");
    assert.deepEqual(legTravel({ ...touch, bank: 0 }), [0.03, 0.03], "both alike wings level");
    near(legTravel({ strut: 0.2, pitch: 0, bank: 1 })[0], 0.2 - 2 * main.halfTrackM * Math.sin(1 * D2R), 1e-12, "the upper less by its height");
    gear.set({ ...frame(1), ...touch });
    assert.equal(gear.mains[0].tyres.morphTargetInfluences![0], 0, "the left tyres round");
    near(gear.mains[1].tyres.morphTargetInfluences![0], 0.03 / strut.tyreM, 1e-12, "the right ones squashed");
  });

  it("turns each gear's wheels from its own touchdown, the same played again", () => {
    gear.set(frame(1));
    const angle = gear.mains[0].axle.hub.rotation.x;
    assert.ok(angle < 0, "the mains roll forward");
    assert.equal(gear.mains[1].axle.hub.rotation.x, angle);
    assert.equal(gear.nose.hub.rotation.x, 0, "the nose wheels still in the air");
    gear.set(frame(3));
    assert.ok(gear.nose.hub.rotation.x < 0, "the nose wheels rolling once down");
    gear.set(frame(-1));
    assert.equal(gear.mains[0].axle.hub.rotation.x, 0, "back before the touchdown");
    gear.set(frame(1));
    assert.equal(gear.mains[0].axle.hub.rotation.x, angle, "again the same");
    gear.set({ ...frame(1), gear: 0 });
    assert.equal(gear.object.visible, false, "up, out of sight");
  });

  it("spins the wheels up over their first metres, then rolls them with the ground", () => {
    near(rolled(0), 0, 1e-12, "still at the touch");
    assert.ok(rolled(1) < 1, "slower than the ground at first");
    near(rolled(4 - 1e-9), rolled(4 + 1e-9), 1e-6, "no jump as they catch up");
    near(rolled(50) - rolled(40), 10, 1e-9, "then with the ground");
    const roll = wheelRoll(track);
    near(roll(frame(1)).main, rolled(68), 1e-9, "the mains from their touch");
    near(roll(frame(3)).nose, rolled(68), 1e-9, "the nose from its own");
    assert.deepEqual(wheelRoll({ frames: [] })(frame(1)), { main: 0, nose: 0 });
  });

  it("is the A321's size, its nose ahead, the same on both sides", () => {
    const { min, max } = boxOf(BODY);
    near(min.z, NOSE_Z, 0.1, "the nose");
    near(max.z, TAIL_Z, 0.1, "the tail");
    near(max.x, -min.x, 0.1, "the wingtips");
    assert.ok(max.x > 17 && max.x < 18.6, `${max.x} m to a wingtip`);
    assert.ok(min.y > -main.belowM + 0.55, "nothing but the wheels near the ground with the legs pushed in");
  });

  it("has its flaps hinged along their leading edges, the same on both sides", () => {
    const flaps = [
      [FLAP_LEFT_INNER, FLAP_HINGES.flapLeftInner],
      [FLAP_LEFT_OUTER, FLAP_HINGES.flapLeftOuter],
      [FLAP_RIGHT_INNER, FLAP_HINGES.flapRightInner],
      [FLAP_RIGHT_OUTER, FLAP_HINGES.flapRightOuter],
    ] as const;
    for (const [part, [ax, , az, bx, , bz]] of flaps) {
      const { min, max } = boxOf(part);
      assert.ok(ax < bx, "the hinge runs left to right");
      near(ax, min.x, 0.1, "its left end");
      near(bx, max.x, 0.1, "its right end");
      near(Math.min(az, bz), min.z, 0.01, "its front");
      assert.ok(max.z > Math.max(az, bz) + 0.3, `its trailing edge behind the hinge: ${max.z}`);
    }
    for (const [l, r] of [[FLAP_HINGES.flapLeftInner, FLAP_HINGES.flapRightInner], [FLAP_HINGES.flapLeftOuter, FLAP_HINGES.flapRightOuter]]) {
      near(-l[3], r[0], 0.1, "their inboard ends");
      near(l[2] + l[5], r[2] + r[5], 0.05, "their depth");
    }
  });

  it("has its fans round their engines' axes, the same on both sides", () => {
    for (const [part, [x, y]] of [[FAN_LEFT, FAN_AXES.fanLeft], [FAN_RIGHT, FAN_AXES.fanRight]] as const) {
      const box = boxOf(part);
      const c = box.getCenter(new Vector3());
      near(c.x, x, 0.03, "fan's centre across");
      near(c.y, y, 0.03, "fan's centre up");
      near(box.max.x - box.min.x, box.max.y - box.min.y, 0.05, "fan's roundness");
    }
    near(FAN_AXES.fanLeft[1], FAN_AXES.fanRight[1], 0.01, "fans' height");
  });

  it("turns its fans with N1, faster as the engines spool up", () => {
    const frames = (n1: number) => [0, 1, 2, 3].map((t) => ({ t, n1 }) as ReplayFrame);
    const idle = fanSpin({ frames: frames(0.2) });
    const reverse = fanSpin({ frames: frames(0.7) });
    assert.ok(idle(1) > 0 && idle(2) > idle(1) && idle(2.5) > idle(2), "the fan turns on");
    assert.ok(reverse(3) > idle(3) * 1.5, "faster at a higher N1");
    near(idle(2.5) - idle(2), (idle(3) - idle(2)) / 2, 1e-9, "steady between frames");
    assert.equal(fanSpin({ frames: [] })(1), 0);
  });

  it("has whole triangles, each corner with its normal, each triangle in one finish", () => {
    for (const [name, part] of Object.entries(ALL)) {
      const g = unpack(part);
      const corners = g.getAttribute("position").count;
      for (const attribute of ["normal", "uv", "color"]) assert.equal(g.getAttribute(attribute).count, corners);
      const index = g.getIndex()!;
      assert.equal(index.count % 3, 0);
      for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < corners);
      // The runs of one finish: one after the other over the whole index,
      // each a material of its own, each finish once.
      let end = 0;
      g.groups.forEach((group, i) => {
        assert.equal(group.start, end, `${name}'s runs in order`);
        assert.equal(group.materialIndex, i);
        assert.ok(group.count > 0 && group.count % 3 === 0, `${name}'s runs of whole triangles`);
        end += group.count;
      });
      assert.equal(end, index.count, `${name}'s runs cover it`);
      assert.equal(new Set(finishesOf(part)).size, part.groups.length, `${name}'s finishes once each`);
    }
  });

  it("finishes the skin in paint, the windows in glass and the engines' insides apart", () => {
    const has = (part: typeof BODY, ...finishes: Finish[]) => assert.deepEqual(finishesOf(part), finishes);
    has(BODY, "paint", "glass", "lip", "duct", "exhaust");
    for (const part of [MAIN_LEFT_TYRES, MAIN_RIGHT_TYRES, NOSE_TYRES]) has(part, "rubber");
    for (const part of [MAIN_LEFT_HUBS, MAIN_RIGHT_HUBS, NOSE_HUBS]) has(part, "metal", "chrome");
    for (const part of [FAN_LEFT, FAN_RIGHT]) has(part, "fan");
    for (const part of [FLAP_LEFT_INNER, FLAP_LEFT_OUTER, FLAP_RIGHT_INNER, FLAP_RIGHT_OUTER]) has(part, "paint");
    // Each finish's corners where it belongs (m: x right, y up, z aft).
    const g = unpack(BODY);
    const p = g.getAttribute("position");
    const index = g.getIndex()!;
    const each = (finish: Finish, check: (x: number, y: number, z: number) => boolean, what: string) => {
      const run = g.groups[finishesOf(BODY).indexOf(finish)];
      for (let i = run.start; i < run.start + run.count; i++) {
        const k = index.getX(i);
        assert.ok(check(p.getX(k), p.getY(k), p.getZ(k)), `${finish} at ${p.getX(k)}, ${p.getY(k)}, ${p.getZ(k)}: not ${what}`);
      }
      return run.count / 3;
    };
    const engine = (x: number, y: number) => Math.hypot(Math.abs(x) - 5.92, y + 0.62) < 1.4;
    // The cabin's windows (45 of them) and the cockpit's, along the cabin's sides.
    assert.ok(each("glass", (x, y, z) => Math.abs(x) < 2.3 && y > 1.4 && y < 2.4 && z > -20 && z < 14, "in the cabin's window band") > 2700, "every window glass");
    each("lip", (x, y, z) => engine(x, y) && z < -4.5, "at an intake's front");
    each("duct", (x, y, z) => engine(x, y) && z > -4.9 && z < -1.2, "inside a nacelle");
    each("exhaust", (x, y, z) => engine(x, y) && z > -2.4 && z < 0.1, "at an engine's back");
  });
});
