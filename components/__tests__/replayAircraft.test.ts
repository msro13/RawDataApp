// The replay's aircraft (components/flightgame/outside/three/a321.ts): the
// baked model stands on the flight model's wheels, its nose ahead.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Box3, Vector3 } from "three";

import { A320CEO_CFM56 } from "../../sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "../../sim/game/replay";
import { unpack, type PackedMesh } from "../flightgame/outside/three/replayGeometry";
import { fanSpin } from "../flightgame/replay/film";
import { maps, parts } from "../flightgame/outside/three/a320.data";
import { NOSE_Z, TAIL_Z } from "../flightgame/outside/three/a321";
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
} from "../flightgame/outside/three/a321.data";

import * as delta from "../flightgame/outside/three/a350.data";
import * as iberia from "../flightgame/outside/three/liveries/iberia.data";
import * as vueling from "../flightgame/outside/three/liveries/vueling.data";

const { main, nose } = A320CEO_CFM56.landingGear!;
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const boxOf = (part: PackedMesh, below = Infinity) => {
  const p = unpack(part).getAttribute("position");
  const box = new Box3();
  for (let i = 0; i < p.count; i++) if (p.getY(i) < below) box.expandByPoint(new Vector3(p.getX(i), p.getY(i), p.getZ(i)));
  return box;
};

describe("the replay's aircraft", () => {
  it("has its main wheels where the flight model's touch, the legs extended", () => {
    for (const [s, part] of [[-1, MAIN_LEFT], [1, MAIN_RIGHT]] as const) {
      // The wheels: what is lower than their axle's height over the ground.
      const { min, max } = boxOf(part, -main.belowM + 0.6);
      near(min.y, -main.belowM, 0.01, "their foot");
      near((min.z + max.z) / 2, main.aftM, 0.02, "their axle");
      near((min.x + max.x) / 2, s * main.halfTrackM, 0.02, "their track");
    }
  });

  it("has its nose wheels at the flight model's height", () => {
    near(boxOf(NOSE_GEAR).min.y, -nose.belowM, 0.01, "their foot");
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

  it("has whole triangles, each corner with its normal", () => {
    for (const part of [BODY, NOSE_GEAR, MAIN_LEFT, MAIN_RIGHT, FLAP_LEFT_INNER, FLAP_LEFT_OUTER, FLAP_RIGHT_INNER, FLAP_RIGHT_OUTER, FAN_LEFT, FAN_RIGHT]) {
      const g = unpack(part);
      const corners = g.getAttribute("position").count;
      for (const name of ["normal", "uv", "color"]) assert.equal(g.getAttribute(name).count, corners);
      const index = g.getIndex()!;
      assert.equal(index.count % 3, 0);
      for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < corners);
    }
  });
});

describe("Lufthansa A320 replay exterior", () => {
  it("has the A320 dimensions and follows the recorded gear contact points", () => {
    const body = boxOf(parts.body);
    near(body.max.x - body.min.x, 35.8, 0.15, "wingspan");
    near(body.max.z - body.min.z, 37.57, 0.12, "length");
    near(boxOf(parts.main).min.y, -main.belowM, 0.01, "main tyres");
    near(boxOf(parts.main, -main.belowM + 0.5).getCenter(new Vector3()).z, main.aftM, 0.02, "main axle");
    near(boxOf(parts.nose).min.y, -nose.belowM, 0.01, "nose tyres");
    assert.ok(boxOf(parts.nose).max.z < -10);
  });

  it("includes each moving surface and all four offline textures", () => {
    for (const section of ["LI", "LO", "RI", "RO"] as const) {
      for (const surface of ["flap", "slat", "spoiler"] as const) {
        const part = parts[`${surface}${section}`];
        assert.ok(unpack(part).getIndex()!.count > 0);
      }
    }
    for (const part of Object.values(parts)) {
      const geometry = unpack(part);
      const n = geometry.getAttribute("position").count;
      assert.equal(geometry.getAttribute("normal").count, n);
      assert.equal(geometry.getAttribute("uv").count, n);
      assert.ok(geometry.getIndex()!.array.every(i => i < n));
    }
    assert.equal(Object.keys(maps).length, 4);
    for (const map of Object.values(maps)) assert.match(map, /^data:image\/jpeg;base64,\/9j\//);
  });
});

describe("Delta A350-900 replay exterior", () => {
  const bounds = (part: typeof delta.BODY) => {
    const geometry = unpack(part, 500);
    geometry.computeBoundingBox();
    return geometry.boundingBox!;
  };

  it("keeps the widebody dimensions and aligns the wheels with the recorded flight", () => {
    const body = bounds(delta.BODY);
    near(body.max.x - body.min.x, 64.75, 0.1, "span");
    near(body.max.z - body.min.z, 66.99, 0.2, "length");
    near(bounds(delta.MAIN).min.y, -main.belowM, 0.01, "main tyres");
    near(bounds(delta.NOSE).min.y, -nose.belowM, 0.01, "nose tyres");
    assert.ok(bounds(delta.NOSE).max.z < -20);
  });

  it("includes the livery and gear textures offline", () => {
    for (const map of [delta.PAINT, delta.TYRES]) assert.match(map, /^data:image\/jpeg;base64,\/9j\//);
  });
});

describe("the other liveries", () => {
  // A WebP's size, from its header (lossy, VP8).
  const sizeOf = (url: string) => {
    assert.match(url, /^data:image\/webp;base64,/);
    const data = Buffer.from(url.split(",")[1], "base64");
    assert.equal(data.toString("latin1", 8, 16), "WEBPVP8 ");
    return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
  };

  it("are textures of the models' own size, offline", () => {
    assert.deepEqual(sizeOf(vueling.BODY), [2048, 2048]);
    assert.deepEqual(sizeOf(vueling.ENGINE), [1024, 1024]);
    assert.deepEqual(sizeOf(iberia.PAINT), [2048, 2048]);
  });
});
