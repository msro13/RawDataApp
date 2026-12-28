// Setup's choices (components/flightgame/setup/choices.ts) and weather
// (weather.ts): the saved text, version 1 read into version 2, the sliders'
// limits, the ceiling's visibility, and the game's start link.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clampWind, DEFAULT_CHOICES, parseChoices, parseStartParams, serializeChoices, startParams } from "../flightgame/setup/choices";
import { approachWeather, ceilingText, ceilingWeather, CEILINGS, parseCeiling, turbulenceText } from "../flightgame/setup/weather";
import { conditionsOf, DAYLIGHT, RAIN, TIMES } from "../flightgame/setup/conditions";
import { whereShort } from "../flightgame/setup/describe";

describe("Setup's choices", () => {
  it("preserves all combinations of light and rain in saves and start links", () => {
    for (const timeOfDay of TIMES) for (const rain of RAIN) {
      const c = { ...DEFAULT_CHOICES, timeOfDay, rain };
      assert.deepEqual(parseChoices(serializeChoices(c)), c);
      assert.deepEqual(conditionsOf(startParams(c)), { timeOfDay, rain });
    }
    assert.deepEqual(conditionsOf({ rain: "hail", timeOfDay: ["night"] }), DAYLIGHT);
    assert.deepEqual(conditionsOf(parseChoices('{"v":2}')!), DAYLIGHT);
    assert.deepEqual(conditionsOf(parseChoices('{"v":1}')!), DAYLIGHT);
  });

  it("limits visibility by the shower or the ceiling, whichever is lower", () => {
    assert.deepEqual(RAIN.map(rain => approachWeather(null, { rain, timeOfDay: "morning" }).visibilityM), [10000, 8000, 5000, 3000]);
    assert.equal(ceilingText(null, "steady"), "No ceiling, visibility 5 km");
    assert.equal(ceilingText(200, "heavy"), "Cloud 200 ft, RVR 550 m");
    assert.deepEqual(approachWeather(200, { rain: "heavy", timeOfDay: "dawn" }),
      { cloudBaseFt: 200, visibilityM: 550, rain: "heavy", timeOfDay: "dawn" });
  });

  it("round-trip through the saved text", () => {
    const c = { ...DEFAULT_CHOICES, dist: 7, angle: 45, side: "L" as const, wind: { fromDeg: 130, speedKt: 15, gustKt: 25 }, ceilingFt: 200 };
    assert.deepEqual(parseChoices(serializeChoices(c)), c);
    assert.deepEqual(parseChoices(serializeChoices(DEFAULT_CHOICES)), DEFAULT_CHOICES);
  });

  it("turn a wind saved before runway 35 with the runway", () => {
    const old = (wind: string) => parseChoices(JSON.stringify({ v: 2, dist: 7, angle: 0, side: "R", wind }))!.wind;
    assert.deepEqual(old("090/15G25"), { fromDeg: 80, speedKt: 15, gustKt: 25 });
    assert.deepEqual(old("010/8"), { fromDeg: 360, speedKt: 8 });
    assert.deepEqual(old("CALM"), DEFAULT_CHOICES.wind);
  });

  it("start a first approach 3 NM straight in, calm and clear (Home's Fly now)", () => {
    assert.equal(whereShort(DEFAULT_CHOICES), "3 NM, straight in");
    assert.equal(DEFAULT_CHOICES.wind.speedKt, 0);
    assert.equal(DEFAULT_CHOICES.turbulence, "NONE");
    assert.equal(DEFAULT_CHOICES.ceilingFt, null);
    const p = startParams(DEFAULT_CHOICES);
    assert.equal(p.wind, "CALM");
    assert.equal(p.turb, "NONE");
    assert.equal(p.ceil, "none");
    assert.equal(turbulenceText(DEFAULT_CHOICES.turbulence), "No turbulence");
    assert.equal(turbulenceText("LIGHT"), "Light turbulence");
  });

  it("read a version 1 save: preset wind and visibility, a distance beyond the new 15 NM", () => {
    const v1 = JSON.stringify({ v: 1, dist: 20, angle: 30, side: "R", wind: "150/25G35", turbulence: "MODERATE", visibility: "MINIMA", sens: "high" });
    const c = parseChoices(v1);
    assert.ok(c);
    assert.equal(c.dist, 15);
    assert.deepEqual(c.wind, { fromDeg: 150, speedKt: 25, gustKt: 35 });
    assert.equal(c.ceilingFt, 200);
    assert.equal(c.turbulence, "MODERATE");
    assert.equal(c.sens, "high");
    assert.equal(parseChoices(JSON.stringify({ v: 1, visibility: "CLEAR" }))?.ceilingFt, null);
    assert.equal(parseChoices(JSON.stringify({ v: 1, visibility: "FOG" }))?.ceilingFt, 100);
  });

  it("read anything else as none, and bad fields as their defaults", () => {
    assert.equal(parseChoices(null), null);
    assert.equal(parseChoices("{oops"), null);
    assert.equal(parseChoices(JSON.stringify({ v: 9 })), null);
    const c = parseChoices(JSON.stringify({ v: 2, dist: "far", angle: 33, wind: "nonsense", ceilingFt: 250 }));
    assert.equal(c?.dist, DEFAULT_CHOICES.dist);
    assert.equal(c?.angle, 35); // to its 5° steps
    assert.deepEqual(c?.wind, DEFAULT_CHOICES.wind);
    assert.equal(c?.ceilingFt, null); // not a stop on the slider
  });

  it("a stick kept at the old default takes Normal; a Low chosen since stays (28 Dec 2026, the user)", () => {
    assert.equal(DEFAULT_CHOICES.sens, "normal");
    const old = (sens: string) => parseChoices(JSON.stringify({ v: 2, sens }))?.sens;
    assert.deepEqual([old("low"), old("normal"), old("high")], ["normal", "normal", "high"]);
    assert.equal(parseChoices(serializeChoices({ ...DEFAULT_CHOICES, sens: "low" }))?.sens, "low");
  });

  it("save the surprise failure; a save without it reads as off, and only on adds it to the link", () => {
    const on = { ...DEFAULT_CHOICES, surprise: true };
    assert.deepEqual(parseChoices(serializeChoices(on)), on);
    const old = JSON.parse(serializeChoices(DEFAULT_CHOICES));
    delete old.surprise;
    assert.equal(parseChoices(JSON.stringify(old))?.surprise, false);
    assert.equal(startParams(on).fail, "surprise");
    assert.equal("fail" in startParams(DEFAULT_CHOICES), false);
    // Still version 2: an older build keeps reading the save.
    assert.equal(JSON.parse(serializeChoices(on)).v, 2);
  });

  it("keep a wind within the sliders", () => {
    assert.deepEqual(clampWind({ fromDeg: 0, speedKt: 12 }), { fromDeg: 360, speedKt: 12 });
    assert.deepEqual(clampWind({ fromDeg: 133, speedKt: 55, gustKt: 90 }), { fromDeg: 130, speedKt: 40, gustKt: 60 });
    assert.deepEqual(clampWind({ fromDeg: 90, speedKt: 0, gustKt: 10 }), { fromDeg: 90, speedKt: 0 }); // calm: no gusts
  });

  it("make the game's start link", () => {
    const p = startParams({ ...DEFAULT_CHOICES, wind: { fromDeg: 230, speedKt: 12 }, ceilingFt: 300 });
    assert.equal(p.wind, "230/12");
    assert.equal(p.ceil, "300");
    assert.equal(startParams({ ...DEFAULT_CHOICES, ceilingFt: null }).ceil, "none");
    assert.equal(startParams({ ...DEFAULT_CHOICES, wind: { fromDeg: 90, speedKt: 0 } }).wind, "CALM");
    assert.equal(whereShort({ dist: 8, angle: 30, side: "L" }), "8 NM, 30° from the left");
    assert.equal(whereShort({ dist: 10, angle: 0, side: "R" }), "10 NM, straight in");
  });
});

describe("the ceiling", () => {
  it("brings its visibility: fog, the CAT I minima, haze, clear", () => {
    assert.deepEqual(ceilingWeather(100), { cloudBaseFt: 100, visibilityM: 300 });
    assert.deepEqual(ceilingWeather(200), { cloudBaseFt: 200, visibilityM: 550 });
    assert.deepEqual(ceilingWeather(1000), { cloudBaseFt: 1000, visibilityM: 3000 });
    assert.deepEqual(ceilingWeather(null), { visibilityM: 10_000 });
    // More cloud height, never less visibility.
    const vis = CEILINGS.map((c) => ceilingWeather(c).visibilityM);
    for (let i = 1; i < vis.length; i++) assert.ok(vis[i] >= vis[i - 1], `${CEILINGS[i]}`);
  });

  it("reads and writes", () => {
    assert.equal(ceilingText(200), "Cloud 200 ft, RVR 550 m");
    assert.equal(ceilingText(null), "No ceiling, visibility 10 km");
    assert.equal(parseCeiling("none"), null);
    assert.equal(parseCeiling("300"), 300);
    assert.equal(parseCeiling("abc"), undefined);
    assert.equal(parseCeiling(undefined), undefined);
  });
});

describe("the game's start from Setup's parameters", () => {
  it("round-trips: the start the game flies is the one Setup chose", () => {
    const c = { ...DEFAULT_CHOICES, dist: 7.5, angle: 45, side: "L" as const, wind: { fromDeg: 230, speedKt: 12, gustKt: 22 }, turbulence: "LIGHT" as const };
    const start = parseStartParams(startParams(c))!;
    assert.equal(start.distNm, 7.5);
    assert.equal(start.angleDeg, 45);
    assert.equal(start.side, "L");
    assert.deepEqual(start.wind, { fromDeg: 230, speedKt: 12, gustKt: 22, turbulence: "LIGHT" });
  });

  it("without a distance, the game's default start; out of range or unreadable, clamped or the defaults", () => {
    assert.equal(parseStartParams({}), undefined);
    const odd = parseStartParams({ dist: "40", angle: "x", side: "?", turb: "SEVERE" })!;
    assert.deepEqual([odd.distNm, odd.angleDeg, odd.side, odd.wind?.turbulence], [20, 0, "R", "NONE"]);
  });
});
