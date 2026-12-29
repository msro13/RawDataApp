import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, PerspectiveCamera, Texture, Vector3 } from "three";
import { a350Faces, flightGlass, glassTransform, projectGlass, SIDE } from "../flightgame/cockpit/glassProjection";

import { unpack } from "../flightgame/cockpit/a350";
import data from "../flightgame/cockpit/a350.data.json";
import { RUNWAY_FAR_DEG, RUNWAY_NEAR_DEG } from "../flightgame/outside/scene";
import { flightFrame, leverOffsets, NAV_SHARE, stationFocal, stationLook, stations, views } from "../flightgame/cockpit/a350Layout";
import { a350Levers } from "../flightgame/cockpit/a350Levers";
import type { Finishes } from "../flightgame/cockpit/finishes";
import { cockpitSide } from "../flightgame/cockpit/sides";
import { drag } from "../flightgame/cockpit/look";

describe("A350 cockpit", () => {
  it("loads every material batch and its movable assemblies offline", () => {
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
    // The thrust and flap levers are made in a350Levers.ts.
    assert.deepEqual(moving, new Set(["gear", "speedbrake"]));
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

  it("makes the thrust and flap levers sound, moving over their guides without touching them", () => {
    const g = globalThis as Record<string, unknown>;
    const pen: unknown = new Proxy({}, { get: (_, name) => (name === "measureText" ? () => ({ width: 40 }) : () => pen), set: () => true });
    const was = g.document;
    g.document = { createElement: () => ({ getContext: () => pen }) };
    const plain = new MeshBasicMaterial();
    const made = a350Levers({ gloss: plain, satin: plain, matt: plain, shadow: plain, dispose() {} } as unknown as Finishes);
    g.document = was;
    const p = new Vector3();
    let triangles = 0;
    for (const group of [made.fixed, made.thrust, made.flaps]) for (const o of group.children as Mesh[]) {
      const { index, attributes } = o.geometry;
      triangles += index!.count / 3;
      assert.ok(index!.array.every(v => v < attributes.position.count));
      assert.ok(attributes.position.array.every(Number.isFinite));
      for (let i = 0; i < attributes.normal.count; i++) {
        assert.ok(Math.abs(p.fromBufferAttribute(attributes.normal as never, i).length() - 1) < 1e-3);
      }
    }
    assert.ok(triangles < 14000, `${triangles} triangles`);
    // The engine failure practice parts the levers down the middle.
    for (const o of made.thrust.children as Mesh[]) {
      const { index, attributes: { position } } = o.geometry;
      for (let i = 0; i < index!.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map(j => Math.sign(position.getX(index!.getX(i + j))));
        assert.ok(a === b && b === c, "a triangle across the middle");
      }
    }
    // Each stands on its gate, forward for more thrust and aft for more flap.
    let before = Infinity;
    for (const thrust of [-1, 0, 25 / 45, 35 / 45, 1]) {
      made.show({ thrust, flaps: 0 });
      assert.ok(made.thrust.rotation.x < before);
      before = made.thrust.rotation.x;
    }
    before = -Infinity;
    for (const flaps of [0, 1, 2, 3, 4]) {
      made.show({ thrust: 0, flaps });
      assert.ok(made.flaps.rotation.x > before);
      before = made.flaps.rotation.x;
    }
    // The handles clear the pedestal at every stop.
    for (const [thrust, flaps] of [[-1, 0], [1, 4]]) {
      made.show({ thrust, flaps });
      made.thrust.updateMatrixWorld(true);
      made.flaps.updateMatrixWorld(true);
      for (const o of [made.thrust.children[1], made.flaps.children[1]] as Mesh[]) {
        const { position } = o.geometry.attributes;
        for (let i = 0; i < position.count; i++) assert.ok(p.fromBufferAttribute(position as never, i).applyMatrix4(o.matrixWorld).y > 0.62);
      }
    }
    made.dispose();
    plain.dispose();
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
        assert.deepEqual(drag(aim, 0, 0, f), aim);
      }
    }
    assert.equal(stationLook("Flight").yaw, 0);
    assert.ok(stations.Flight.eye[0] > 0);
    assert.ok(stations.Captain.eye[0] < 0);
    assert.deepEqual(stations.Right.eye, stations.Flight.eye);
  });
});

describe("A350 right-seat framing", () => {
  it("keeps the runway and the complete PFD clear of the controls", () => {
    for (const [w, h, top, bottom, left, right, controlsTop] of [
      [852, 393, 0, 21, 155, 247, 174],
      [667, 375, 0, 0, 96, 172, 175],
      [393, 852, 59, 34, 96, 189, 593],
      [320, 568, 20, 0, 96, 156, 403],
      [820, 1180, 24, 20, 96, 222, 888],
      [1024, 768, 24, 20, 96, 222, 476],
      [1440, 900, 0, 0, 96, 222, 628],
    ]) {
      const frame = flightFrame(w, h, { top, bottom, left, right, controlsTop });
      const aim = stationLook("Flight", frame);
      const lens = stationFocal("Flight", w, h, aim.zoom, frame);
      const cam = new PerspectiveCamera(360 / Math.PI * Math.atan(h / (2 * lens)), w / h, 0.02, 10);
      cam.position.fromArray(stations.Flight.eye);
      cam.rotation.set(aim.pitch * Math.PI / 180, -aim.yaw * Math.PI / 180, 0, "YXZ");
      cam.updateMatrixWorld();
      const transform = projectGlass(cam, w, h, flightGlass(frame, stations.Flight.eye));
      assert.ok(transform);
      assert.ok(glassTransform(transform).startsWith("matrix("));
      const tl = new Vector3(SIDE, 0, 0).applyMatrix4(transform);
      const br = new Vector3(2 * SIDE, SIDE, 0).applyMatrix4(transform);
      const size = br.x - tl.x;
      assert.ok(Math.abs(size - (br.y - tl.y)) < 1e-5);
      // Measure against the usable screen, excluding the OS safe area.
      assert.ok(size >= 210 && size + 1e-5 >= 0.52 * Math.min(w, h - top - bottom), `${w}×${h}: ${size}`);
      assert.ok(tl.x >= 0 && br.x <= w && tl.y > top && br.y <= h - bottom);
      assert.ok(br.y < controlsTop || (tl.x > left && br.x < w - right));
      const navRight = tl.x - size * frame.navGap;
      if (w < h) assert.ok(navRight < 0);
      else assert.ok(navRight - size * NAV_SHARE > left);
      for (const down of [RUNWAY_NEAR_DEG, RUNWAY_FAR_DEG, 11]) {
        const p = cam.position.clone().add(new Vector3(0, -Math.tan(down * Math.PI / 180), -1)).project(cam);
        assert.ok(Math.abs(p.x) < 1e-6);
        const y = (1 - p.y) * h / 2;
        assert.ok(y > top + 40 && y < tl.y - 15);
      }
      cam.rotation.y += 0.2;
      cam.updateMatrixWorld();
      const panned = projectGlass(cam, w, h, flightGlass(frame, stations.Flight.eye));
      assert.ok(panned && glassTransform(panned).startsWith("matrix3d("));
    }
  });

  it("has an unobstructed approach through the modelled right windshield", () => {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    const deck = data.parts.map(part => new Mesh(unpack(part), material));
    const eye = new Vector3(...stations.Flight.eye);
    const slope = (deg: number) => Math.tan(deg * Math.PI / 180);
    for (const down of [RUNWAY_NEAR_DEG, RUNWAY_FAR_DEG, 11]) {
      for (const across of [-6, 0, 6]) {
        const ray = new Raycaster(eye, new Vector3(slope(across), -slope(down), -1).normalize());
        assert.equal(ray.intersectObjects(deck).length, 0);
      }
    }
    deck.forEach(mesh => mesh.geometry.dispose());
    material.dispose();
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
          const transform = projectGlass(camera, w, h, a350Faces[index * 2]);
          assert.ok(transform);
          // The second of the pair follows on from the first.
          const next = projectGlass(camera, w, h, a350Faces[index * 2 + 1]);
          const edge = new Vector3(SIDE, SIDE, 0).applyMatrix4(transform);
          assert.ok(next && new Vector3(0, SIDE, 0).applyMatrix4(next).distanceTo(edge) < 1e-6);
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
