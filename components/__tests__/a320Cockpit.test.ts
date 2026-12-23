import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";

import { unpack } from "../flightgame/cockpit/a320";
import data from "../flightgame/cockpit/a320.data.json";
import { places } from "../flightgame/cockpit/a320Displays";
import { cutouts, type PanelName } from "../flightgame/cockpit/a320Kit";
import { A320_VIEWS, a320Faces, a320Focal, a320Frame, a320Levers, a320Look, a320Station, eyeAt, hiddenShare } from "../flightgame/cockpit/a320Layout";
import { FITTINGS } from "../flightgame/cockpit/a320Panels";
import { lining } from "../flightgame/cockpit/a320Shell";
import { projectGlass, SIDE } from "../flightgame/cockpit/glassProjection";
import { RUNWAY_FAR_DEG, RUNWAY_NEAR_DEG } from "../flightgame/outside/scene";

const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);
const SCREENS = [
  { w: 393, h: 852, top: 59, bottom: 34, left: 96, right: 189, controlsTop: 593 },
  { w: 852, h: 393, top: 0, bottom: 21, left: 155, right: 247, controlsTop: 174 },
  { w: 820, h: 1180, top: 24, bottom: 20, left: 96, right: 222, controlsTop: 888 },
];

describe("the A320's deck", () => {
  it("unpacks every part of the model", () => {
    for (const p of data.parts) {
      const g = unpack(p);
      assert.equal(g.attributes.position.count, p.count);
      assert.equal(g.attributes.color.count, p.count);
      assert.ok(g.attributes.color.array.every(Number.isFinite));
      assert.ok(g.index!.array.every((v) => v < p.count));
      g.dispose();
    }
    assert.deepEqual(new Set(data.parts.map((p) => p.motion)), new Set(["", "thrust", "speedbrake"]));
  });

  it("fills every opening of every panel", () => {
    assert.deepEqual(Object.keys(FITTINGS).sort(), Object.keys(data.panels).sort());
    for (const name of Object.keys(data.panels) as PanelName[]) {
      assert.equal(FITTINGS[name].length, cutouts(name).fittings.length, name);
    }
  });

  it("gives each live opening its own display", () => {
    const ids = Object.values(FITTINGS).flat().flatMap((f) => (f.kind === "display" ? [f.id] : []));
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(places().size, ids.length);
    for (const id of ["pfd1", "nd1", "ewd", "sd", "nd2", "pfd2", "isis", "clock", "fcu", "gear", "mcduL", "mcduR"]) assert.ok(ids.includes(id), id);
  });

  it("moves the levers toward their detents", () => {
    const at = (o: Partial<Parameters<typeof a320Levers.at>[0]>) => a320Levers.at({ thrust: 0, flaps: 0, speedbrake: 0, gearDown: true, ...o });
    // About the shaft, a positive turn leans the levers aft.
    assert.ok(at({ thrust: 1 }).thrust < at({ thrust: 25 / 45 }).thrust);
    assert.ok(at({ thrust: 25 / 45 }).thrust < at({}).thrust);
    assert.ok(at({ thrust: -1 }).thrust > at({}).thrust);
    assert.ok(at({ speedbrake: 1 }).speedbrake > 0.05);
    assert.ok(at({ flaps: 4 }).flapsMm > at({ flaps: 1 }).flapsMm);
    assert.ok(at({ gearDown: false }).gearMm < at({}).gearMm);
  });
});

describe("the A320's views", () => {
  const camera = (view: (typeof A320_VIEWS)[number], seat: 1 | 2, s: (typeof SCREENS)[number]) => {
    const frame = a320Frame(s.w, s.h, s);
    const look = a320Look(view, seat, frame), focal = a320Focal(view, s.w, s.h, 1, frame);
    const cam = new PerspectiveCamera((360 / Math.PI) * Math.atan(s.h / (2 * focal)), s.w / s.h, 0.02, 10);
    cam.position.set(...a320Station(view, seat).eye);
    cam.rotation.set((look.pitch * Math.PI) / 180, (-look.yaw * Math.PI) / 180, 0, "YXZ");
    cam.updateMatrixWorld();
    return cam;
  };

  it("shows the runway and the pilot's own PFD from either seat", () => {
    for (const s of SCREENS) for (const seat of [1, 2] as const) {
      const cam = camera("Cockpit", seat, s);
      const m = projectGlass(cam, s.w, s.h, a320Faces(SIDE)[seat === 1 ? 0 : 3]);
      assert.ok(m);
      const tl = new Vector3(0, 0, 0).applyMatrix4(m), br = new Vector3(SIDE, SIDE, 0).applyMatrix4(m);
      assert.ok(tl.x > 0 && br.x < s.w, `${s.w}: ${tl.x} to ${br.x}`);
      assert.ok(br.y < (s.h > s.w ? s.controlsTop : s.h - s.bottom));
      for (const down of [RUNWAY_NEAR_DEG, RUNWAY_FAR_DEG]) {
        const p = cam.position.clone().add(new Vector3(0, -tan(down), -1)).project(cam);
        const y = ((1 - p.y) * s.h) / 2;
        assert.ok(y > s.top + 30 && y < tl.y, `${s.w}: ${y}`);
      }
    }
  });

  it("keeps the approach clear of the windows' frames and the glareshield", () => {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    const deck = [...data.parts.map(unpack), lining()].map((g) => new Mesh(g, material));
    for (const seat of [1, 2] as const) for (const down of [RUNWAY_NEAR_DEG, RUNWAY_FAR_DEG, 11]) for (const across of [-6, 0, 6]) {
      const ray = new Raycaster(new Vector3(...eyeAt(seat)), new Vector3(tan(across), -tan(down), -1).normalize());
      assert.equal(ray.intersectObjects(deck).length, 0, `${seat} ${down} ${across}`);
    }
    deck.forEach((m) => m.geometry.dispose());
    material.dispose();
  });

  it("cuts off only what the glareshield hides of the displays", () => {
    const [x, y, z] = eyeAt(1);
    assert.ok(x < 0);
    assert.ok(hiddenShare({ y, z }) < 0.05); // the pilots' eyes see them whole
    assert.ok(hiddenShare({ y: y + 0.3, z }) > 0.2);
    assert.equal(hiddenShare({ y: 0.9, z }), 0);
    assert.equal(hiddenShare({ y: 1.6, z: 0.15 }), 1);
  });

  it("aims every view with a lens that fits", () => {
    for (const s of SCREENS) for (const view of A320_VIEWS) {
      const frame = a320Frame(s.w, s.h, s);
      assert.ok(a320Focal(view, s.w, s.h, 1, frame) > 0);
      assert.equal(a320Focal(view, s.w, s.h, 2, frame), 2 * a320Focal(view, s.w, s.h, 1, frame));
    }
  });
});
