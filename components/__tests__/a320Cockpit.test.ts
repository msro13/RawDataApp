import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Texture, Vector3 } from "three";

import { unpack } from "../flightgame/cockpit/a320";
import data from "../flightgame/cockpit/a320.data.json";
import { CABIN, cabinPart, modelSeen, modelShade, panelShade } from "../flightgame/cockpit/a320Cabin";
import { places } from "../flightgame/cockpit/a320Displays";
import { cutouts, panelFrame, type PanelName, PRINT_MM } from "../flightgame/cockpit/a320Kit";
import { a320Levers, a320Stations, hiddenShare } from "../flightgame/cockpit/a320Layout";
import { panelOverlay } from "../flightgame/cockpit/a320Materials";
import { EXTRAS, FITTINGS } from "../flightgame/cockpit/a320Panels";
import { lining } from "../flightgame/cockpit/a320Shell";
import { stations, views } from "../flightgame/cockpit/a350Layout";
import { RUNWAY_FAR_DEG, RUNWAY_NEAR_DEG } from "../flightgame/outside/scene";

const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);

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

  it("draws what the views can see of it, and has a shade for every corner", () => {
    const seen = modelSeen();
    const [fixed] = data.parts;
    const all = Array.from({ length: fixed.indices / 3 }, (_, i) => seen(i)).filter(Boolean).length;
    const g = unpack(fixed, modelShade(0), seen);
    assert.equal(g.index!.count, all * 3);
    assert.ok(all > fixed.indices / 6 && all < fixed.indices / 3);
    g.dispose();
    data.parts.forEach((p, i) => assert.equal(modelShade(i).length, p.count));
  });

  it("unpacks the cabin round it", () => {
    for (const p of CABIN) {
      const g = cabinPart(p);
      assert.equal(g.attributes.color.count, p.count);
      assert.ok(g.index!.array.every((v) => v < p.count), p.name);
      assert.ok(g.attributes.position.array.every((v) => Math.abs(v) < 3), p.name);
      g.dispose();
    }
  });

  it("shades each panel between black and full light", () => {
    for (const name of Object.keys(data.panels) as PanelName[]) {
      const [x0, y0, x1, y1] = data.panels[name].box;
      for (const [x, y] of [[x0, y0], [x1, y1], [(x0 + x1) / 2, (y0 + y1) / 2], [x0 - 50, y1 + 50]]) {
        const s = panelShade(name, x, y);
        assert.ok(s > 0.2 && s <= 1, `${name}: ${s}`);
      }
    }
  });

  it("fills every opening of every panel", () => {
    assert.deepEqual(Object.keys(FITTINGS).sort(), Object.keys(data.panels).sort());
    for (const name of Object.keys(data.panels) as PanelName[]) {
      assert.equal(FITTINGS[name].length, cutouts(name).fittings.length, name);
    }
  });

  it("gives each live opening its own display", () => {
    const all = [...Object.values(FITTINGS).flat(), ...Object.values(EXTRAS).flatMap((list) => list.map(([f]) => f))];
    const ids = all.flatMap((f) => (f.kind === "display" ? [f.id] : []));
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(places().size, ids.length);
    for (const id of ["pfd1", "nd1", "ewd", "sd", "nd2", "pfd2", "isis", "clock", "fcu", "gear", "mcduL", "mcduR"]) assert.ok(ids.includes(id), id);
  });

  it("stands what the model has no opening for clear of what it has", () => {
    for (const [name, list] of Object.entries(EXTRAS) as [PanelName, (typeof EXTRAS)["main"]][]) {
      const holes = cutouts(name).fittings.filter((_, i) => !["cover", "slot"].includes(FITTINGS[name][i].kind));
      const [x0, y0, x1, y1] = data.panels[name].box;
      for (const [f, x, y, w, h] of list!) {
        assert.ok(x > x0 && x < x1 && y > y0 && y < y1, `${name} ${f.kind} ${x},${y}`);
        for (const c of holes) {
          // The gear panel's stepped opening is as wide as its two plates.
          if (name === "main" && c.w > 100 && c.w < 125) continue;
          assert.ok(Math.abs(c.x - x) >= (c.w + w) / 2 - 0.6 || Math.abs(c.y - y) >= (c.h + h) / 2 - 0.6, `${name} ${x},${y} on ${c.x},${c.y}`);
        }
      }
    }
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
  it("keeps the pedestal and overhead printing ahead of the plates from Flight with either depth convention", () => {
    const texture = new Texture();
    const ink = panelOverlay(texture);
    // Slope bias can reverse this clearance when looking across a panel.
    assert.equal(ink.polygonOffset, false);
    assert.equal(ink.depthTest, true);
    assert.equal(ink.depthWrite, false);
    const deck = new Mesh(unpack(data.parts[0], undefined, modelSeen()), new MeshBasicMaterial({ side: DoubleSide }));
    const eye = new Vector3(...a320Stations.Flight.eye);
    // SPEED, FLAPS, FWD CABIN and the crossbleed label.
    for (const [panel, x, y] of [["aft", -146, -565], ["aft", 142, -569], ["air", -9, 1115], ["air", 42, 1072]] as const) {
      const label = new Vector3(x, y, PRINT_MM).applyMatrix4(panelFrame(panel));
      const ray = new Raycaster(eye, label.clone().sub(eye).normalize());
      const [plate] = ray.intersectObject(deck);
      const gap = plate.distance - eye.distanceTo(label);
      assert.ok(gap > 0 && gap < 0.001, `${panel} ${x},${y}: ${gap} m`);
    }
    deck.geometry.dispose();
    deck.material.dispose();
    ink.dispose();
    texture.dispose();
  });

  it("are the A350's, moved to the narrower cockpit", () => {
    assert.deepEqual(Object.keys(a320Stations).sort(), [...views].sort());
    for (const v of views) {
      const { eye, yaw, pitch } = a320Stations[v];
      assert.deepEqual([yaw, pitch], [stations[v].yaw, stations[v].pitch], v);
      const down = stations[v].eye[1] - eye[1], aft = eye[2] - stations[v].eye[2];
      assert.ok(Math.abs(down - 0.17) < 1e-9 && Math.abs(aft - 0.02) < 1e-9, v);
      assert.ok(Math.abs(eye[0]) <= Math.abs(stations[v].eye[0]), v);
    }
  });

  it("keeps the approach clear of the windows' frames and the glareshield", () => {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    const deck = [...data.parts.map((p) => unpack(p)), ...CABIN.map(cabinPart), lining()].map((g) => new Mesh(g, material));
    const eye = new Vector3(...a320Stations.Flight.eye);
    for (const down of [RUNWAY_NEAR_DEG, RUNWAY_FAR_DEG, 11]) for (const across of [-6, 0, 6]) {
      const ray = new Raycaster(eye, new Vector3(tan(across), -tan(down), -1).normalize());
      assert.equal(ray.intersectObjects(deck).length, 0, `${down} ${across}`);
    }
    deck.forEach((m) => m.geometry.dispose());
    material.dispose();
  });

  it("cuts off only what the glareshield hides of the displays", () => {
    const [, y, z] = a320Stations.Captain.eye;
    assert.ok(hiddenShare({ y, z }) < 0.05); // the pilots' eyes see them whole
    assert.ok(hiddenShare({ y: y + 0.3, z }) > 0.1);
    assert.equal(hiddenShare({ y: 0.9, z }), 0);
    assert.equal(hiddenShare({ y: 1.6, z: 0.15 }), 1);
  });
});
