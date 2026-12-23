// The pilot's PFD and ND in the 3D cockpit, on both aircraft: forward over
// the glareshield, on the panel, and the tap that sends them from one to
// the other.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Matrix4, PerspectiveCamera, Vector3 } from "three";

import { flightFrame, stationFocal, stationLook } from "../flightgame/cockpit/a350Layout";
import { DECKS } from "../flightgame/cockpit/decks";
import { between, dockedPair, floatingPair, pointOnGlass, projectGlass, SIDE, tapsPair } from "../flightgame/cockpit/glassProjection";

const SCREENS = [
  [852, 393, { top: 0, bottom: 21, left: 155, right: 247, controlsTop: 174 }],
  [393, 852, { top: 59, bottom: 34, left: 96, right: 189, controlsTop: 593 }],
  [1024, 768, { top: 24, bottom: 20, left: 96, right: 222, controlsTop: 476 }],
] as const;

// Each aircraft from the first officer's seat, as the game opens on it.
function seated([w, h, insets]: (typeof SCREENS)[number], aircraft: keyof typeof DECKS) {
  const deck = DECKS[aircraft], frame = flightFrame(w, h, insets);
  const look = stationLook("Flight", frame, deck.stations);
  const cam = new PerspectiveCamera((360 / Math.PI) * Math.atan(h / (2 * stationFocal("Flight", w, h, look.zoom, frame))), w / h, 0.02, 10);
  cam.position.fromArray(deck.stations.Flight.eye);
  cam.rotation.set((look.pitch * Math.PI) / 180, (-look.yaw * Math.PI) / 180, 0, "YXZ");
  cam.updateMatrixWorld();
  const project = (m: Matrix4) => projectGlass(cam, w, h, m);
  const on = (pair: ReturnType<typeof floatingPair>) => ({ housing: project(pair.housing), nd: project(pair.nd), pfd: project(pair.pfd) });
  return { deck, look, floating: floatingPair(frame, deck.stations.Flight.eye), docked: dockedPair(deck.faces), project, on };
}
const middle = (m: Matrix4 | null) => new Vector3(SIDE / 2, SIDE / 2, 0).applyMatrix4(m!);

describe("the floating PFD and ND", () => {
  it("stand in the same place on both aircraft, the same way ahead", () => {
    for (const s of SCREENS) {
      const a = seated(s, "A320"), b = seated(s, "A350");
      assert.deepEqual(a.look, b.look);
      for (const part of ["housing", "nd", "pfd"] as const) {
        const [p, q] = [middle(a.on(a.floating)[part]), middle(b.on(b.floating)[part])];
        assert.ok(p.distanceTo(q) < 0.01, `${s[0]} ${part}`);
      }
    }
  });

  it("go back to the first officer's own two on the panel", () => {
    for (const aircraft of ["A320", "A350"] as const) {
      const { docked, deck } = seated(SCREENS[0], aircraft);
      assert.equal(docked.nd, deck.faces[2]);
      assert.equal(docked.pfd, deck.faces[3]);
      // The housing spans the two of them.
      const corner = (m: Matrix4, x: number) => new Vector3(x, 0, 0).applyMatrix4(m);
      assert.ok(corner(docked.housing, 0).distanceTo(corner(docked.nd, 0)) < 1e-9);
      assert.ok(corner(docked.housing, 2 * SIDE).distanceTo(corner(docked.pfd, SIDE)) < 1e-9);
    }
  });

  it("travel in a straight line, from one end to the other", () => {
    const { floating, docked } = seated(SCREENS[0], "A320");
    const at = (k: number) => new Vector3(SIDE, SIDE, 0).applyMatrix4(between(floating.pfd, docked.pfd, k));
    assert.ok(at(0).distanceTo(new Vector3(SIDE, SIDE, 0).applyMatrix4(floating.pfd)) < 1e-12);
    assert.ok(at(1).distanceTo(new Vector3(SIDE, SIDE, 0).applyMatrix4(docked.pfd)) < 1e-12);
    assert.ok(at(0.5).distanceTo(at(0).lerp(at(1), 0.5)) < 1e-12);
  });
});

describe("a tap on them", () => {
  it("finds the display's own point under the finger", () => {
    const { project, docked } = seated(SCREENS[0], "A320");
    const m = project(docked.pfd)!;
    const p = new Vector3(120, 310, 0).applyMatrix4(m);
    const q = pointOnGlass(m, p.x, p.y)!;
    assert.ok(Math.abs(q.u - 120) < 1e-6 && Math.abs(q.v - 310) < 1e-6);
  });

  it("counts on either of the two, floating or on the panel, and nowhere else", () => {
    for (const s of SCREENS) for (const aircraft of ["A320", "A350"] as const) {
      const { on, floating, docked } = seated(s, aircraft);
      for (const [pair, afloat] of [[on(floating), true], [on(docked), false]] as const) {
        for (const part of ["nd", "pfd"] as const) {
          const p = middle(pair[part]);
          assert.ok(tapsPair(pair, p.x, p.y, afloat), `${aircraft} ${part} ${afloat}`);
        }
        const top = new Vector3(SIDE, 0, 0).applyMatrix4(pair.pfd!);
        assert.ok(!tapsPair(pair, s[0] / 2, 10, afloat), aircraft); // the windshield
        assert.ok(!tapsPair(pair, top.x + 60, top.y - 60, afloat), aircraft);
      }
    }
  });
});
