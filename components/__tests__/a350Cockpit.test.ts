import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PerspectiveCamera, Texture, Vector3 } from "three";
import { a350Faces, projectGlass, SIDE } from "../flightgame/cockpit/glassProjection";

import { unpack } from "../flightgame/cockpit/a350";
import data from "../flightgame/cockpit/a350.data.json";
import { leverOffsets, stationFocal, stationLook, stations, views } from "../flightgame/cockpit/a350Layout";
import { cockpitSide } from "../flightgame/cockpit/sides";
import { drag } from "../flightgame/cockpit/look";

describe("A350 cockpit", () => {
  it("loads every material batch and all four movable assemblies offline", () => {
    const moving = new Set<string>();
    for (const p of data.parts) {
      const g = unpack(p);
      const mat = data.materials[p.material];
      if (p.motion) moving.add(p.motion);
      assert.equal(g.attributes.position.count, p.count);
      assert.equal(g.attributes.normal.count, p.count);
      if (mat.image >= 0) {
        assert.equal(g.attributes.uv.count, p.count);
        assert.ok(data.images[mat.image].startsWith("iVBOR"));
      }
      assert.equal(p.indices % 3, 0);
      assert.ok(g.index!.array.every(v => v < p.count));
      g.computeBoundingSphere();
      assert.ok(g.boundingSphere!.radius > 0);
      g.dispose();
    }
    assert.deepEqual(moving, new Set(["thrust", "gear", "flaps", "speedbrake"]));
  });

  it("moves each lever in the direction of its selected detent", () => {
    const idle = { thrust: 0, flaps: 0, speedbrake: 0, gearDown: true };
    const a = leverOffsets(idle);
    const b = leverOffsets({ thrust: 1, flaps: 4, speedbrake: 1, gearDown: false });
    assert.ok(b.thrust < a.thrust);
    assert.ok(leverOffsets({ ...idle, thrust: -1 }).thrust > a.thrust);
    assert.ok(Math.abs((b.flaps - a.flaps) - 0.08208) < 1e-6);
    assert.equal(b.flaps, b.speedbrake);
    assert.ok(b.gearY > a.gearY && b.gearZ < a.gearZ);
  });

  it("mirrors the side stations and moves only the flying pilot's grip", () => {
    const atlas = new Texture();
    for (const sign of [-1, 1]) {
      const side = cockpitSide(sign, atlas);
      const grip = side.mesh.children[0];
      const joint = grip.getWorldPosition(new Vector3());
      assert.ok(Math.abs(joint.x - sign * 1.163) < 0.001);
      assert.ok(joint.z < stations.Flight.eye[2]);
      assert.ok(joint.y < stations.Flight.eye[1]);
      const g = side.mesh.geometry;
      assert.ok(g.index!.array.every(v => v < g.attributes.position.count));
      assert.ok(g.attributes.normal.array.every(Number.isFinite));
      assert.equal(g.attributes.uv.count, g.attributes.position.count);
      side.update({ side: sign > 0 ? 2 : 1, roll: 1, pitch: 1 });
      assert.ok(grip.rotation.y * sign > 0);
      assert.ok(grip.rotation.x > 0);
      assert.ok(grip.getWorldPosition(new Vector3()).equals(joint));
      side.update({ side: sign > 0 ? 1 : 2, roll: 1, pitch: 1 });
      assert.equal(grip.rotation.x, 0);
      assert.equal(grip.rotation.y, 0);
      side.dispose();
    }
    atlas.dispose();
  });

  it("preserves aim on drag start from every panel, including the ceiling", () => {
    for (const v of views) {
      const aim = stationLook(v);
      for (const [w, h] of [[393, 852], [852, 393]]) {
        const f = stationFocal(v, w, h, 1);
        assert.ok(f > 0);
        assert.equal(stationFocal(v, w, h, 2), 2 * f);
        assert.deepEqual(drag(aim, 0, 0, f, true), aim);
      }
    }
    assert.equal(stationLook("Flight").yaw, 0);
    assert.ok(stations.Flight.eye[0] > 0);
    assert.ok(stations.Captain.eye[0] < 0);
    assert.deepEqual(stations.Right.eye, stations.Flight.eye);
  });
});

describe("A350 main displays", () => {
  it("keeps both pairs on the glass through camera changes and zoom", () => {
    for (const station of ["Captain", "Deck", "Flight"] as const) {
      const { eye, pitch, yaw } = stations[station];
      for (const [w, h, zoom] of [[393, 852, 1], [852, 393, 4]]) {
        const f = stationFocal(station, w, h, zoom);
        const camera = new PerspectiveCamera(360 / Math.PI * Math.atan(h / (2 * f)), w / h, 0.02, 10);
        camera.position.fromArray(eye);
        camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, 0, "YXZ");
        camera.updateMatrixWorld();
        for (const [index, left] of [467, 1270].entries()) {
          const transform = projectGlass(camera, w, h, a350Faces[index]);
          assert.ok(transform);
          for (const u of [0, 1, 2]) {
            for (const v of [0, 1]) {
              const point = new Vector3(left + 153 * u - 1024, -221 - 154 * v, 5.2)
                .multiplyScalar(0.00122)
                .applyAxisAngle(new Vector3(1, 0, 0), -13 * Math.PI / 180)
                .add(new Vector3(0, 1.239, -0.095)).project(camera);
              const css = new Vector3(u * SIDE, v * SIDE, 0).applyMatrix4(transform);
              assert.ok(Math.abs(css.x - (point.x + 1) * w / 2) < 1e-6);
              assert.ok(Math.abs(css.y - (1 - point.y) * h / 2) < 1e-6);
            }
          }
        }
      }
    }
  });
});
