import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { crewInviteText, shareText, decodeInvite, encodeInvite, gameFor, invitation, inviteUrl, outcome, resultOf, weeklyScenario } from "../community/invite";
import { parseStartParams, startParams, DEFAULT_CHOICES } from "../flightgame/setup/choices";
import { filmTime } from "../flightgame/replay/clip";
import { landingFigures, parseHistory, serializeHistory, type LandingEntry } from "../flightgame/landing/history";
import { trends } from "../progress/trends";
import { weekOf, weeklyEvent, eventPoints, eventValue } from "../../sim/game/events";
import { windInit } from "../../sim/world/wind";
import { dailyGame } from "../flightgame/landing/games";

const now = new Date("2026-12-15T23:59:00Z");
const td = { distM: 382.2, centreM: -3.142, sinkFpm: 141 };
const target = resultOf(92, 1.17, td);
const seed = 4294967295;
const round = invitation({ seed, day: "2026-12-14" }, target, now);

describe("Your controls", () => {
  it("has no identity fields and preserves conditions past midnight", () => {
    const token = new URL(inviteUrl(round)).searchParams.get("flight");
    const opened = decodeInvite(token, now)!;
    assert.deepEqual(opened, round);
    assert.deepEqual(gameFor(opened), dailyGame("2026-12-14"));
    assert.deepEqual(windInit(opened.seed), windInit(seed));
    assert.deepEqual(target, { score: 92, g: 1.17, centre: -314, distance: 382 });
    assert.equal(encodeInvite({ ...round, ...{ name: "private" } }).includes("private"), false);
  });
  it("keeps the playable challenge separate from membership in shared messages", () => {
    const flight = invitation({ seed }, target);
    const code = "c011ea6e1234";
    const duel = new URL(shareText(flight).split("\n").at(-1)!);
    const crew = new URL(crewInviteText("Training", code, encodeInvite(flight)).split("\n").at(-1)!);
    assert.equal(duel.pathname, "/duel");
    assert.equal(duel.searchParams.has("join"), false);
    assert.equal(crew.pathname, "/community");
    assert.equal(crew.searchParams.get("join"), code);
    assert.deepEqual(decodeInvite(crew.searchParams.get("flight")), flight);
    assert.equal(crew.searchParams.get("flight"), duel.searchParams.get("flight"));
    assert.equal(crewInviteText("Training", code, "invalid").includes("flight="), false);
  });
  it("accepts every weekly scenario, including the five-mile approach", () => {
    for (let n = 0; n < 5; n++) {
      const week = weekOf(new Date(now.getTime() + n * 604800000));
      const test = invitation(weeklyScenario(week), target, now);
      assert.equal(weeklyEvent(week).index, n);
      assert.deepEqual(decodeInvite(encodeInvite(test), now), test);
    }
  });
  it("preserves gusts, intercept, runway side and cloud in a custom setup", () => {
    const approach = parseStartParams(startParams({ ...DEFAULT_CHOICES, dist: 13, angle: 65, side: "L",
      wind: { fromDeg: 270, speedKt: 21, gustKt: 34 }, turbulence: "MODERATE" }));
    const test = invitation({ seed, approach, ceiling: 400 }, target, now);
    assert.deepEqual(decodeInvite(encodeInvite(test), now), test);
    const rainy = invitation({ seed, approach, ceiling: 400, rain: "light", timeOfDay: "morning" }, target, now);
    assert.deepEqual(decodeInvite(encodeInvite(rainy), now), rainy);
    assert.equal(decodeInvite(encodeInvite(rainy).replace("morning", "bad"), now), null);
    assert.equal(decodeInvite(encodeInvite(test).replace(".65.L.", ".99.L."), now), null);
  });
  it("rejects expired, corrupted and unsupported links", () => {
    const s = encodeInvite(round);
    for (const bad of [null, undefined, [s], "2" + s.slice(1), s + ".x", s.replace("2027-01-14", "2099-01-01"), s.replace("92.", "101."), s.replace(String(seed), "0"), s.replace("d2026-12-14", "d2026-13-14")]) {
      assert.equal(decodeInvite(bad, now), null);
    }
    assert.equal(decodeInvite(s, new Date("2027-01-15")), null);
    assert.equal(outcome(91, 92), "You’re behind by 1 point");
    assert.equal(outcome(92, 92), "It’s a tie");
    assert.equal(outcome(94, 92), "You win by 2 points");
  });
});

describe("community practice", () => {
  it("rotates on Monday UTC and ranks event-specific results", () => {
    assert.equal(weekOf(new Date("2026-12-13T23:59:59Z")), "2026-12-07");
    assert.equal(weekOf(now), "2026-12-14");
    const a = { ...target, stable: true };
    assert.equal(eventPoints(1, [a]), -314);
    assert.equal(eventValue(1, -314), "3.14 m");
    assert.equal(eventPoints(3, [a, a]), null);
    assert.equal(eventPoints(3, [a, a, { ...a, score: 95 }]), 279);
    assert.equal(eventValue(4, eventPoints(4, [a])!), "93.6 pts");
    assert.equal(eventPoints(4, [a])! - eventPoints(4, [{ ...a, stable: false }])!, 100);
  });
  it("uses only recent comparable attempts and tolerates old logbooks", () => {
    const h: LandingEntry[] = Array.from({ length: 13 }, (_, i) => ({ id: String(i), at: now.toISOString(),
      kind: i === 12 ? "daily" : "challenge", title: "", detail: "",
      td: landingFigures({ peakG: 1.17, bounced: false, touchdown: td }),
      report: { grade: "Smooth", score: 80 + i, crashed: false, items: [{ label: "Centreline", value: "left", lost: 1, verdict: "fair" }] },
    }));
    const stats = trends(parseHistory(serializeHistory(h))!)!;
    assert.equal(stats.average, 86.5);
    assert.equal(stats.scores.length, 10);
    assert.deepEqual(stats.marks[0], { x: -3.14, y: 382 });
    assert.equal(stats.focus?.count, 5);
    assert.equal(trends([{ ...h[0], td: undefined }])?.marks.length, 0);
    assert.equal(trends([h[12]]), null);
  });
  it("plays the two seconds around touchdown at 40 percent speed", () => {
    assert.equal(filmTime(-4, 3), -1);
    assert.equal(filmTime(-4, 5.5), 0);
    assert.equal(filmTime(-4, 8), 1);
    assert.equal(filmTime(-4, 10), 3);
  });
});
