import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";

import { unpackA320 } from "../flightgame/cockpit/a320Look";
import data from "../flightgame/cockpit/a320Look.data.json";
import {
  A320_GLASS_GAP, A320_NEAR, a320Faces, a320Focal, a320Look, a320Stations, a320Views, ecamScreens, panelZ, screenLefts,
} from "../flightgame/cockpit/a320Layout";
import { deckLayout } from "../flightgame/cockpit/deckLayout";
import { projectGlass, SIDE } from "../flightgame/cockpit/glassProjection";

describe("A321 free look: the cabin", () => {
  it("unpacks every part, with the gear lever apart, at the A350 deck's detail", () => {
    let triangles = 0;
    const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const part of data.parts) {
      const g = unpackA320(part);
      const count = g.attributes.position.count;
      assert.equal(count, part.count);
      assert.equal(g.attributes.normal.count, count);
      const image = data.materials[part.material].image;
      assert.ok(image < data.images.length);
      // Texture coordinates where there is a texture, none where not.
      assert.equal(g.attributes.uv?.count, image >= 0 ? count : undefined);
      assert.ok(g.index!.array.every(i => i < count));
      g.computeBoundingBox();
      for (const k of [0, 1, 2] as const) {
        bounds.min[k] = Math.min(bounds.min[k], g.boundingBox!.min.getComponent(k));
        bounds.max[k] = Math.max(bounds.max[k], g.boundingBox!.max.getComponent(k));
      }
      triangles += g.index!.count / 3;
      g.dispose();
    }
    assert.equal(data.parts.filter(p => "motion" in p && p.motion === "gear").length, 1);
    // Simplified for an iPhone's web view: the source's 422,000 triangles
    // and 10 MB did not load there; the A350's 219,000 and 2.9 MB do.
    assert.ok(triangles > 80_000 && triangles < 200_000, `${triangles} triangles`);
    assert.ok(JSON.stringify(data).length < 3.5e6);
    // The flight deck only, in the fixed deck's frame: about 3.2 m across.
    assert.ok(bounds.min[0] > -0.45 && bounds.max[0] < 0.45);
    assert.ok(bounds.min[2] > -0.2 && bounds.max[2] < 0.5);
  });
});

describe("A321 free look: the stations", () => {
  it("keeps every eye inside the flight deck and zooms by the lens", () => {
    for (const view of a320Views) {
      const [x, y, z] = a320Stations[view].eye;
      assert.ok(Math.abs(x) < 0.3 && y > 0 && y < 0.35 && z > -0.1 && z < 0.45, view);
      for (const [w, h] of [[393, 852], [852, 393], [1024, 768]]) {
        const f = a320Focal(view, w, h, 1);
        assert.ok(f > 0);
        assert.equal(a320Focal(view, w, h, 2), 2 * f);
      }
    }
    assert.deepEqual(a320Look("Flight"), { yaw: 0, pitch: -16.4, zoom: 1 });
    assert.ok(a320Stations.Flight.eye[0] < 0); // the captain's side
  });
});

describe("A321 free look: the displays", () => {
  // The screens' corners as the fixed deck has them (deckLayout.ts), in 3D.
  const corner = (left: number, u: number, v: number) => {
    const y = 0.1041 - 0.0398 * v;
    return new Vector3(left + 0.0428 * u, y, panelZ(y));
  };

  it("lays each pilot's PFD and ND, and the gap between them, on the model's screens", () => {
    for (const view of ["Flight", "Captain", "Deck"] as const) {
      const { eye, pitch, yaw } = a320Stations[view];
      for (const [w, h, zoom] of [[393, 852, 1], [852, 393, 3]]) {
        const f = a320Focal(view, w, h, zoom);
        const camera = new PerspectiveCamera(360 / Math.PI * Math.atan(h / (2 * f)), w / h, A320_NEAR, 10);
        camera.position.fromArray(eye);
        camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, 0, "YXZ");
        camera.updateMatrixWorld();
        const rows = [[screenLefts.captainPfd, screenLefts.captainNd], [screenLefts.firstOfficerNd, screenLefts.firstOfficerPfd]];
        for (const [index, lefts] of rows.entries()) {
          const transform = projectGlass(camera, w, h, a320Faces[index], 2 * SIDE + A320_GLASS_GAP);
          assert.ok(transform, view);
          lefts.forEach((left, screen) => {
            for (const u of [0, 1]) {
              for (const v of [0, 1]) {
                const point = corner(left, u, v).project(camera);
                const css = new Vector3(screen * (SIDE + A320_GLASS_GAP) + u * SIDE, v * SIDE, 0).applyMatrix4(transform);
                assert.ok(Math.abs(css.x - (point.x + 1) * w / 2) < 1e-6);
                assert.ok(Math.abs(css.y - (1 - point.y) * h / 2) < 1e-6);
              }
            }
          });
        }
      }
    }
  });

  it("uses the fixed deck's own screen places", () => {
    const deck = deckLayout(393, 852, false);
    const scale = deck.pfd.width / 0.0428;
    assert.ok(Math.abs((deck.nd.left - deck.pfd.left) / scale - (screenLefts.captainNd - screenLefts.captainPfd)) < 1e-9);
    assert.ok(ecamScreens.upper.y > ecamScreens.lower.y);
  });
});
