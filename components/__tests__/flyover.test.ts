// The Apple Maps windshield's geometry (components/flightgame/outside/
// flyover.ts): the game's runway laid onto Heathrow 27L, MapKit's camera
// keeping the eye at the pilots' whatever pitch it allows, and the map's
// frame and outline.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { courseDeg, EARTH_M, flyoverCamera, flyoverFrame, flyoverOutline, HEATHROW_27L, nextPitchCap, type FlyoverCamera } from "../flightgame/outside/flyover";
import type { OutsidePose } from "../flightgame/outside/scene";
import { SHOULDER, type Sill } from "../flightgame/outside/sill";
import { defaultILS } from "../../sim/world/ils";

const D2R = Math.PI / 180;
const NM = 1852;

// A pose on the game's approach: `back` m before its threshold, `right` m
// right of its centreline, the eyes `eyeFt` up, on its course.
const pose = (back: number, right: number, eyeFt: number, o: Partial<OutsidePose> = {}): OutsidePose => ({
  northM: defaultILS.thresholdX_m - right, // the game's course is east: right is south
  eastM: defaultILS.thresholdY_m - back,
  heightFt: eyeFt,
  eyeFt,
  headingDeg: 90,
  pitchDeg: 2.5,
  bankDeg: 0,
  ...o,
});

// Where the camera's eye is: metres north and east of 27L's threshold, and up.
function eyeOf(c: FlyoverCamera) {
  const down = (90 - c.pitch) * D2R;
  const up = c.distance * Math.sin(down);
  const ahead = c.distance * Math.cos(down);
  const cn = (c.latitude - HEATHROW_27L.latitude) * D2R * EARTH_M;
  const ce = (c.longitude - HEATHROW_27L.longitude) * D2R * EARTH_M * Math.cos(HEATHROW_27L.latitude * D2R);
  return { n: cn - ahead * Math.cos(c.heading * D2R), e: ce - ahead * Math.sin(c.heading * D2R), up };
}

describe("the Apple Maps windshield", () => {
  it("knows 27L: 269.7° true from its threshold to the far end", () => {
    assert.ok(Math.abs(HEATHROW_27L.courseDeg - 269.69) < 0.05, `${HEATHROW_27L.courseDeg}`);
    assert.ok(Math.abs(courseDeg({ latitude: 51, longitude: 0 }, { latitude: 51, longitude: 0.01 }) - 90) < 1e-9);
  });

  it("lays the game's threshold on 27L's, its final on 27L's final", () => {
    const at = eyeOf(flyoverCamera(pose(0, 0, 50)));
    assert.ok(Math.hypot(at.n, at.e) < 0.5, `${at.n.toFixed(2)}, ${at.e.toFixed(2)} m from the threshold`);
    assert.ok(Math.abs(at.up - 50 * 0.3048) < 0.01);
    // 3 NM out: 3 NM east of the threshold (27L's final comes in from the east).
    const c = flyoverCamera(pose(3 * NM, 0, 950));
    const out = eyeOf(c);
    assert.ok(Math.abs(Math.hypot(out.n, out.e) - 3 * NM) < 1);
    assert.ok(Math.abs(courseDeg(HEATHROW_27L, { latitude: HEATHROW_27L.latitude + (out.n / EARTH_M) / D2R, longitude: HEATHROW_27L.longitude + (out.e / (EARTH_M * Math.cos(HEATHROW_27L.latitude * D2R))) / D2R }) - (HEATHROW_27L.courseDeg - 180)) < 0.05);
    // Flying the runway's course, looking down it.
    assert.ok(Math.abs(c.heading - HEATHROW_27L.courseDeg) < 1e-9);
    // 100 m right of the centreline in the game: right of 27L's too (north of it, landing west).
    const r = eyeOf(flyoverCamera(pose(2 * NM, 100, 600)));
    const across = r.n * Math.cos(HEATHROW_27L.courseDeg * D2R + Math.PI / 2) + r.e * Math.sin(HEATHROW_27L.courseDeg * D2R + Math.PI / 2);
    assert.ok(Math.abs(across - 100) < 0.5, `${across.toFixed(2)} m right`);
  });

  it("looks the game's 5° below the nose, or as flat as MapKit allows, the eye staying put", () => {
    const free = flyoverCamera(pose(3 * NM, 0, 950));
    assert.ok(Math.abs(free.pitch - (90 - (5 - 2.5))) < 1e-9);
    const capped = flyoverCamera(pose(3 * NM, 0, 950), 70);
    assert.equal(capped.pitch, 70);
    const a = eyeOf(free);
    const b = eyeOf(capped);
    assert.ok(Math.hypot(a.n - b.n, a.e - b.e) < 0.5 && Math.abs(a.up - b.up) < 0.01, "the same eye");
    // Nose high (a flare at 7°): no flatter than MapKit's limit either.
    assert.ok(flyoverCamera(pose(0, 0, 30, { pitchDeg: 7 })).pitch <= 89);
    // On the runway, the eyes no lower than 2 m.
    assert.ok(eyeOf(flyoverCamera(pose(-500, 0, 0))).up >= 2 - 1e-9);
    assert.equal(flyoverCamera(pose(0, 0, 100, { bankDeg: -8 })).bank, -8);
  });

  it("finds MapKit's pitch limit: lowered when it gives less, kept or raised when it gives what was asked", () => {
    assert.equal(nextPitchCap(75, 77, 72.4), 72.4);
    assert.equal(nextPitchCap(75, 77, 77), 77);
    assert.equal(nextPitchCap(75, 60, 60), 75); // looking further down than the limit: no news
    assert.equal(nextPitchCap(88, 90, 90), 89);
  });

  it("frames the map with a margin for the bank, and cuts it to the glareshield's edge", () => {
    const [x, y, w, h, px, py] = flyoverFrame(393, 300);
    assert.ok(x < 0 && y < 0 && x + w > 393 && y + h > 300);
    assert.deepEqual([px, py], [196.5, 150]);
    assert.deepEqual(flyoverOutline(393, 300), []);
    const sill: Sill = { y: 200, cx: 196.5, flat: 120, k: 0.393, drop: 60, shoulder: SHOULDER.portrait };
    const o = flyoverOutline(393, 300, sill);
    assert.deepEqual(o.slice(0, 4), [0, 0, 393, 0]);
    assert.equal(o.length % 2, 0);
    // Down the right side to the edge, along it to the left, every point inside the view.
    assert.equal(o[4], 393);
    assert.equal(o[o.length - 2], 0);
    for (let i = 1; i < o.length; i += 2) assert.ok(o[i] >= 0 && o[i] <= 300);
    // The level part at the sill's top.
    const mid = o.findIndex((v, i) => i % 2 === 0 && v === 196.5);
    assert.ok(mid === -1 || o[mid + 1] === 200);
  });
});
