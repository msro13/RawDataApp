// Tests for the geodesy module. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  LocalFrame,
  destination,
  inverse,
  magneticToTrue,
  parseAngle,
  parseLatLon,
  trueToMagnetic,
} from "../geo";

const near = (actual: number, expected: number, tol: number, what = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual} vs ${expected} (±${tol})`);

// Geoscience Australia's Vincenty example (GRS80; WGS-84 differs by < 1 mm here).
const FLINDERS_PEAK = { lat: -(37 + 57 / 60 + 3.7203 / 3600), lon: 144 + 25 / 60 + 29.5244 / 3600 };
const BUNINYONG = { lat: -(37 + 39 / 60 + 10.1561 / 3600), lon: 143 + 55 / 60 + 35.3839 / 3600 };

// Approximate aerodrome reference points, for sanity checks only (the
// scenario will use the chart and AIP values).
const EGKK = parseLatLon("510853N 0001125W");
const EGSS = parseLatLon("515306N 0001406E");

describe("Vincenty", () => {
  it("matches the published Flinders Peak → Buninyong line", () => {
    const r = inverse(FLINDERS_PEAK, BUNINYONG);
    near(r.distanceM, 54972.271, 0.01, "distance");
    near(r.initialBearingDeg, 306 + 52 / 60 + 5.37 / 3600, 1e-4, "initial bearing");
    near(r.finalBearingDeg, 307 + 10 / 60 + 25.07 / 3600, 1e-4, "final bearing");
  });

  it("direct and inverse agree", () => {
    const p = destination(EGKK, 37.5, 80_000);
    const r = inverse(EGKK, p);
    near(r.distanceM, 80_000, 1e-3, "distance");
    near(r.initialBearingDeg, 37.5, 1e-8, "bearing");
  });

  it("puts Stansted about 47 NM from Gatwick", () => {
    near(inverse(EGKK, EGSS).distanceM / 1852, 47, 1, "EGKK–EGSS NM");
  });
});

describe("LocalFrame", () => {
  const mid = { lat: (EGKK.lat + EGSS.lat) / 2, lon: (EGKK.lon + EGSS.lon) / 2 };
  const frame = new LocalFrame(mid);

  it("round-trips positions to under a millimetre", () => {
    for (const p of [EGKK, EGSS, mid, destination(mid, 300, 60_000)]) {
      const { north, east } = frame.toLocal(p);
      const back = frame.toLatLon(north, east);
      near(back.lat, p.lat, 1e-8, "lat");
      near(back.lon, p.lon, 1e-8, "lon");
    }
    const o = frame.toLocal(mid);
    near(Math.hypot(o.north, o.east), 0, 1e-6, "origin");
  });

  it("keeps distances within a metre across the route", () => {
    const a = frame.toLocal(EGKK);
    const b = frame.toLocal(EGSS);
    near(Math.hypot(b.north - a.north, b.east - a.east), inverse(EGKK, EGSS).distanceM, 1, "plane vs ellipsoid");
  });

  it("gives the meridian convergence west and east of the origin", () => {
    const west = { lat: mid.lat, lon: mid.lon - 0.2 };
    const expected = 0.2 * Math.sin((mid.lat * Math.PI) / 180);
    near(frame.gridNorthOffset(west), expected, 0.02 * expected, "west");
    near(frame.gridNorthOffset({ lat: mid.lat, lon: mid.lon + 0.2 }), -expected, 0.02 * expected, "east");
  });

  it("recovers a runway's true course from its two thresholds", () => {
    const thr = destination(EGKK, 80, 1500);
    const end = destination(thr, 257.7, 3000);
    const a = frame.toLocal(thr);
    const b = frame.toLocal(end);
    const grid = (Math.atan2(b.east - a.east, b.north - a.north) * 180) / Math.PI;
    const centre = frame.toLatLon((a.north + b.north) / 2, (a.east + b.east) / 2);
    // The true course turns ~0.03° along 3 km at this latitude; compare with
    // the azimuth at the centre (mean of the end azimuths).
    const line = inverse(thr, end);
    const atCentre = (line.initialBearingDeg + line.finalBearingDeg) / 2;
    near(frame.gridToTrue(grid, centre), atCentre, 0.005, "course");
  });
});

describe("chart coordinates", () => {
  it("reads the usual printed formats", () => {
    near(parseAngle("N51 08.9"), 51 + 8.9 / 60, 1e-9);
    near(parseAngle("51°08'53.2\"N"), 51 + 8 / 60 + 53.2 / 3600, 1e-9);
    near(parseAngle("N510853.20"), 51 + 8 / 60 + 53.2 / 3600, 1e-9);
    near(parseAngle("W0001125"), -(11 / 60 + 25 / 3600), 1e-9);
    near(parseAngle("E000 14.1"), 14.1 / 60, 1e-9);
    near(parseAngle("5108.9N"), 51 + 8.9 / 60, 1e-9);
    near(parseAngle("-0.1903"), -0.1903, 1e-12);
    assert.throws(() => parseAngle("N51 x8"));
  });

  it("reads whole positions", () => {
    const a = parseLatLon("N51 08.9 W000 11.4");
    near(a.lat, 51 + 8.9 / 60, 1e-9);
    near(a.lon, -11.4 / 60, 1e-9);
    const b = parseLatLon("510853N 0001125W");
    near(b.lon, -(11 / 60 + 25 / 3600), 1e-9);
    const c = parseLatLon("51.1481, -0.1903");
    near(c.lat, 51.1481, 1e-12);
    near(c.lon, -0.1903, 1e-12);
  });

  it("applies magnetic variation East positive", () => {
    assert.equal(trueToMagnetic(100, -1), 101); // VAR 1°W
    assert.equal(magneticToTrue(101, -1), 100);
    assert.equal(trueToMagnetic(0.5, 1), 359.5);
  });
});
