// The pilot's progress (components/progress, 13 Dec 2026, the plan's "Fun
// and progression" row, Phase 2): the Career's levels, stars and opening;
// the landing games; the flare cue; the points and the ranks; currency with
// its standby day; the badges; and what one landing earned.
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BADGES } from "@/data/badges";
import { CHAPTERS, LEVELS } from "@/data/career";
import { RANKS } from "@/data/progression";
import type { FailureEntry } from "@/components/flightgame/failures/history";
import { flareCue } from "@/components/flightgame/landing/cue";
import { CHALLENGE_GAME, dailyGame, landingGameOf } from "@/components/flightgame/landing/games";
import { parseHistory, type LandingEntry } from "@/components/flightgame/landing/history";
import { earnedBadges } from "@/components/progress/badges";
import { careerOutcome, careerProgress, levelById, levelRoute, starsAt, starText, type CareerResult } from "@/components/progress/career";
import { awardsOf, progressOf } from "@/components/progress/progress";
import { currencyOf, localDay } from "@/components/progress/streak";
import { landingXp, NO_SOURCES, rankOf, xpOf } from "@/components/progress/xp";
import { FAILURE_IDS } from "@/sim/failures/types";
import { WIND_LIMITS } from "@/components/flightgame/setup/weather";
import { flareFtOf } from "@/sim/aircraft/profiles/game";

let n = 0;
const landing = (o: Partial<LandingEntry> & { score?: number; crashed?: boolean } = {}): LandingEntry => {
  const { score = 80, crashed = false, ...rest } = o;
  return {
    id: `l${n++}`,
    at: "2026-12-10T10:00:00.000Z",
    kind: "challenge",
    title: "Challenge",
    detail: "",
    report: { score, grade: "Smooth", crashed, items: [] },
    ...rest,
  };
};
const drill = (failure: FailureEntry["report"]["failure"], score: number, o: Partial<FailureEntry> = {}): FailureEntry => ({
  id: `d${n++}`,
  at: "2026-12-10T10:00:00.000Z",
  mode: "drill",
  title: failure,
  detail: "",
  report: { failure, title: failure, score, grade: "Good", crashed: false, items: [] },
  ...o,
});
const won = (ids: string[], score = 95): CareerResult[] => ids.map((level) => ({ level, score, crashed: false }));

describe("the Career's levels", () => {
  it("has unique ids, known chapters and drills, and winds and cloud the setup offers", () => {
    const ids = new Set(LEVELS.map((l) => l.id));
    assert.equal(ids.size, LEVELS.length);
    for (const l of LEVELS) {
      assert.ok(CHAPTERS.some((c) => c.id === l.chapter), l.id);
      if (l.drill) assert.ok(FAILURE_IDS.includes(l.drill), l.id);
      if (l.wind) {
        assert.ok(l.wind.speedKt >= 0 && l.wind.speedKt <= WIND_LIMITS.maxKt, l.id);
        if (l.wind.gustKt !== undefined) assert.ok(l.wind.gustKt - l.wind.speedKt <= WIND_LIMITS.maxGustKt, l.id);
        assert.equal(l.wind.fromDeg % WIND_LIMITS.dirStep, 0, l.id);
      }
      if (l.ceilingFt !== undefined) assert.ok(l.ceilingFt >= 205, `${l.id}: cloud above the DA`);
      assert.ok(l.stars.every((s, i) => i === 0 || l.stars[i - 1] < s), l.id);
    }
    // The flare cue only in Base training.
    assert.ok(LEVELS.filter((l) => l.flareCue).every((l) => l.chapter === "base"));
    // Each chapter has levels, in the chapters' order.
    let last = -1;
    for (const l of LEVELS) {
      const i = CHAPTERS.findIndex((c) => c.id === l.chapter);
      assert.ok(i >= last, `${l.id} out of its chapter's order`);
      last = i;
    }
  });

  it("wins stars on the level's thresholds, none for a crash", () => {
    const at = [40, 60, 75, 85, 95] as const;
    assert.equal(starsAt(39, false, at), 0);
    assert.equal(starsAt(40, false, at), 1);
    assert.equal(starsAt(84, false, at), 3);
    assert.equal(starsAt(95, false, at), 5);
    assert.equal(starsAt(95, true, at), 0);
    assert.equal(starText(3), "★★★☆☆");
  });

  it("opens the first level only, then each after a star", () => {
    const p = careerProgress([]);
    const all = p.chapters.flatMap((c) => c.levels);
    assert.equal(all[0].open, true);
    assert.ok(all.slice(1).every((l) => !l.open));
    assert.equal(p.next?.level.id, "base-1");
    const q = careerProgress(won(["base-1"], 45));
    assert.equal(q.chapters[0].levels[1].open, true);
    assert.equal(q.next?.level.id, "base-2");
  });

  it("keeps a chapter shut until its gate is met", () => {
    // Base training at one star a level: 4, short of Crosswind's 6.
    const base = LEVELS.filter((l) => l.chapter === "base").map((l) => l.id);
    const shut = careerProgress(won(base, 30));
    assert.equal(shut.chapters[1].open, false);
    assert.equal(shut.chapters[1].levels[0].open, false);
    // Two more stars anywhere in it open it.
    const open = careerProgress([...won(base, 30), ...won(["base-1"], 55)]);
    assert.equal(open.chapters[1].open, true);
    assert.equal(open.chapters[1].levels[0].open, true);
  });

  it("takes no star and shuts no chapter that three stars a level had given (27 Dec 2026)", () => {
    const old: Record<string, readonly number[]> = { 25: [25, 55, 75], 30: [30, 60, 80], 20: [20, 50, 70], 40: [40, 75, 90] };
    const gates = [0, 5, 7, 5, 4];
    const count = (at: readonly number[], score: number) => at.filter((t) => score >= t).length;
    const scores = [0, 20, 25, 30, 40, 50, 55, 60, 70, 75, 80, 90, 100];
    for (const l of LEVELS) for (const s of scores) assert.ok(starsAt(s, false, l.stars) >= count(old[l.stars[0]], s), `${l.id} at ${s}`);
    CHAPTERS.forEach((c, i) => {
      if (i === 0) return;
      // Every level before it starred, by every mix of the old one, two and three.
      const levels = LEVELS.filter((l) => l.chapter === CHAPTERS[i - 1].id);
      for (let mix = 0; mix < 3 ** levels.length; mix++) {
        const at = levels.map((l, k) => old[l.stars[0]][Math.floor(mix / 3 ** k) % 3]);
        const was = levels.reduce((n, l, k) => n + count(old[l.stars[0]], at[k]), 0);
        const is = levels.reduce((n, l, k) => n + starsAt(at[k], false, l.stars), 0);
        if (was >= gates[i]) assert.ok(is >= c.gate, `${c.id}: ${was} stars were enough, now ${is}`);
      }
    });
  });

  it("takes each level's best, from landings and drills", () => {
    const p = careerProgress([...won(["base-1"], 45), ...won(["base-1"], 92), { level: "base-1", score: 99, crashed: true }]);
    assert.equal(p.chapters[0].levels[0].stars, 5);
    assert.equal(p.chapters[0].levels[0].best, 92);
    assert.equal(p.next?.level.id, "base-2");
  });

  it("keeps the stars won under an older scoring, and shows the best of the latest", () => {
    const old = won(["base-1"], 100);
    assert.equal(careerProgress(old).chapters[0].levels[0].best, 100);
    const now = { level: "base-1", score: 64, crashed: false, scoring: 2 };
    for (const flown of [[...old, now], [now, ...old]]) {
      const l = careerProgress(flown).chapters[0].levels[0];
      assert.equal(l.best, 64);
      assert.equal(l.stars, 5);
    }
  });

  it("says what a landing did: a level opened, a better best, the gate", () => {
    const l1 = levelById("base-1")!;
    const before = careerProgress([]);
    const after = careerProgress(won(["base-1"], 50));
    const o = careerOutcome(l1, 50, false, before, after);
    assert.equal(o.stars, 2);
    assert.equal(o.opened?.id, "base-2");
    assert.equal(o.celebrate, true);
    const none = careerOutcome(l1, 20, false, before, careerProgress([{ level: "base-1", score: 20, crashed: false }]));
    assert.equal(none.stars, 0);
    assert.match(none.subtitle, /Score 25 for a star/);
    const base = LEVELS.filter((l) => l.chapter === "base").map((l) => l.id);
    const gated = careerProgress(won(base, 30));
    const g = careerOutcome(levelById("base-4")!, 30, false, gated, gated);
    assert.match(g.subtitle, /2 more stars here to open Crosswind/);
  });

  it("sends a landing level to the landing game and a drill level to its drill", () => {
    assert.deepEqual(levelRoute(levelById("xw-10")!).params, { mode: "career", level: "xw-10" });
    assert.deepEqual(levelRoute(levelById("nn-brakes")!).params, { mode: "drill", failure: "LOSS_OF_BRAKING", level: "nn-brakes" });
  });
});

describe("the landing games", () => {
  it("are chosen by the address", () => {
    assert.equal(landingGameOf("landing", undefined), CHALLENGE_GAME);
    assert.equal(landingGameOf(undefined, undefined), null);
    assert.equal(landingGameOf("drill", "nn-brakes"), null);
    assert.equal(landingGameOf("career", "nn-brakes"), null, "a drill level is not the landing game");
    assert.equal(landingGameOf("career", "nope"), null);
    const xw = landingGameOf("career", "xw-15")!;
    assert.equal(xw.kind, "career");
    assert.equal(xw.ranks, false);
    assert.deepEqual(xw.wind, { fromDeg: 80, speedKt: 15 });
    const daily = landingGameOf("daily", undefined, new Date("2026-12-13T23:59:00Z"))!;
    assert.equal(daily.day, "2026-12-13");
    assert.equal(daily.ranks, true);
    assert.deepEqual(daily, dailyGame("2026-12-13"));
  });

  it("cues the flare in Base training only", () => {
    assert.equal(landingGameOf("career", "base-1")!.flareCue, true);
    assert.equal(landingGameOf("career", "base-4")!.flareCue, false);
    assert.equal(CHALLENGE_GAME.flareCue, false);
  });
});

describe("the flare cue", () => {
  it("says FLARE from 30 ft, RETARD from 20 ft while the levers are up, nothing on the wheels", () => {
    assert.equal(flareCue(45, false, false), null);
    assert.equal(flareCue(30, false, false), "FLARE");
    assert.equal(flareCue(25, false, true), "FLARE");
    assert.equal(flareCue(20, false, false), "RETARD");
    assert.equal(flareCue(12, false, true), "FLARE");
    assert.equal(flareCue(3, true, false), null);
    assert.equal(flareCue(undefined, false, false), null);
    assert.equal(flareCue(null, false, false), null);
  });

  it("comes 15 ft higher in the A350", () => {
    const ft = flareFtOf("A350");
    assert.equal(ft, flareFtOf("A320") + 15);
    assert.equal(flareCue(46, false, false, ft), null);
    assert.equal(flareCue(45, false, false, ft), "FLARE");
    assert.equal(flareCue(20, false, false, ft), "RETARD");
  });
});

describe("points and ranks", () => {
  it("pays a landing by its score and stars, nothing for a crash", () => {
    assert.equal(landingXp(landing({ score: 92 })), 10 + 9 + 20);
    assert.equal(landingXp(landing({ score: 50 })), 10 + 5 + 5);
    assert.equal(landingXp(landing({ score: 92, crashed: true })), 0);
    // A Career level's own thresholds: lc-1's, 80 for five.
    assert.equal(landingXp(landing({ kind: "career", level: "lc-1", score: 86 })), 10 + 8 + 25);
  });

  it("counts drills, answers, interviews and each level's first star", () => {
    assert.equal(xpOf(NO_SOURCES), 0);
    const src = {
      ...NO_SOURCES,
      landings: [landing({ kind: "career", level: "base-1", score: 50 }), landing({ kind: "career", level: "base-1", score: 50 })],
      drills: [drill("WINDSHEAR", 80), drill("STALL", 30)],
      runs: [{ id: "r", at: "2026-12-10T10:00:00Z", kind: "quiz" as const, phaseId: null, correct: 7, answered: 10, total: 10, durationS: 60 }],
    };
    // Two landings of 25, one first star of 30, drills 50 + 20, 7 answers.
    assert.equal(xpOf(src), 25 + 25 + 30 + 50 + 20 + 14);
  });

  it("ranks by the table, with the way to the next", () => {
    assert.equal(rankOf(0).rank.title, "Cadet");
    assert.equal(rankOf(299).rank.title, "Cadet");
    const so = rankOf(300);
    assert.equal(so.rank.title, "Second Officer");
    assert.equal(so.next?.title, "First Officer");
    assert.equal(so.toNext, 700);
    assert.equal(rankOf(650).progress, 0.5);
    const top = rankOf(1e6);
    assert.equal(top.rank.title, RANKS[RANKS.length - 1].title);
    assert.equal(top.next, null);
    assert.equal(top.progress, 1);
  });
});

describe("currency", () => {
  const at = (day: string) => new Date(`${day}T12:00:00`).toISOString();
  const now = new Date("2026-12-13T18:00:00");

  it("counts the days in a row, today's once flown", () => {
    const c = currencyOf([at("2026-12-11"), at("2026-12-12"), at("2026-12-13")], [], now);
    assert.equal(c.days, 3);
    assert.equal(c.today, true);
    assert.equal(c.standby, false);
  });

  it("keeps the run open until today is over", () => {
    const c = currencyOf([at("2026-12-11"), at("2026-12-12")], [], now);
    assert.equal(c.days, 2);
    assert.equal(c.today, false);
  });

  it("forgives one missed day a week, not two", () => {
    const one = currencyOf([at("2026-12-09"), at("2026-12-10"), at("2026-12-12"), at("2026-12-13")], [], now);
    assert.equal(one.days, 4);
    assert.equal(one.standby, true);
    const two = currencyOf([at("2026-12-07"), at("2026-12-09"), at("2026-12-10"), at("2026-12-12"), at("2026-12-13")], [], now);
    assert.equal(two.days, 4, "the second miss within the week ends the run");
    const yesterday = currencyOf([at("2026-12-10"), at("2026-12-11")], [], now);
    assert.equal(yesterday.days, 2, "yesterday missed: today can still keep it");
    const gone = currencyOf([at("2026-12-09"), at("2026-12-10")], [], now);
    assert.equal(gone.days, 0);
  });

  it("counts drills as flying, and landings in 90 days for recency", () => {
    const c = currencyOf([at("2026-12-01"), at("2026-11-01"), at("2026-06-01")], [at("2026-12-13")], now);
    assert.equal(c.today, true);
    assert.equal(c.recent, 2);
    assert.equal(c.current, false);
    assert.equal(currencyOf([at("2026-12-01"), at("2026-11-01"), at("2026-10-01")], [], now).current, true);
  });

  it("remembers the longest run", () => {
    const days = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-12-13"];
    const c = currencyOf(days.map(at), [], now);
    assert.equal(c.days, 1);
    assert.equal(c.longest, 7);
    assert.equal(localDay(new Date(2026, 0, 5, 9)), "2026-01-05");
  });
});

describe("badges", () => {
  const td = (o: Partial<NonNullable<LandingEntry["td"]>> = {}) => ({ g: 1.2, sinkFpm: 150, centreM: 1.5, bounced: false, ...o });

  it("are earned by a landing's figures, never by a bounced one", () => {
    const earned = (l: LandingEntry[]) => earnedBadges({ ...NO_SOURCES, landings: l }, careerProgress([]), currencyOf([], []));
    assert.deepEqual([...earned([])], []);
    assert.deepEqual([...earned([landing({ td: td() })])], ["first"]);
    const soft = earned([landing({ td: td({ g: 1.04, sinkFpm: 55, centreM: -0.3 }) })]);
    for (const b of ["greaser", "kiss", "centreline"] as const) assert.ok(soft.has(b), b);
    assert.equal(earned([landing({ td: td({ g: 1.04, bounced: true }) })]).has("greaser"), false);
  });

  it("are earned by drills, the quiz, the interview and the Career", () => {
    const src = {
      ...NO_SOURCES,
      drills: [drill("WINDSHEAR", 80), drill("LOSS_OF_BRAKING", 60)],
      runs: [{ id: "r", at: "2026-12-10T10:00:00Z", kind: "quiz" as const, phaseId: null, correct: 10, answered: 10, total: 10, durationS: 60 }],
    };
    const b = earnedBadges(src, careerProgress(won(["xw-25"].concat())), currencyOf([], []));
    assert.ok(b.has("windshear"));
    assert.equal(b.has("brakes"), false);
    assert.ok(b.has("quiz"));
    assert.ok(b.has("crosswind"));
    assert.equal(b.has("typeRated"), false);
    const every = earnedBadges(NO_SOURCES, careerProgress(won(LEVELS.map((l) => l.id))), currencyOf([], []));
    assert.ok(every.has("typeRated"));
    assert.ok(every.has("cat1"));
  });

  it("each badge has a unique id", () => {
    assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  });
});

describe("what a landing earned", () => {
  it("is the points, a promotion and the new badges", () => {
    const now = new Date("2026-12-13T18:00:00");
    const many = Array.from({ length: 6 }, () => landing({ score: 95, td: { g: 1.2, sinkFpm: 150, centreM: 1.5, bounced: false } }));
    const before = progressOf({ ...NO_SOURCES, landings: many }, now);
    assert.equal(before.rank.rank.title, "Cadet");
    const after = progressOf({ ...NO_SOURCES, landings: [...many, landing({ score: 95, td: { g: 1.03, sinkFpm: 80, centreM: 0.1, bounced: false } })] }, now);
    const a = awardsOf(before, after);
    assert.equal(a.xp, 44);
    assert.equal(a.rankUp?.rank.title, "Second Officer");
    assert.deepEqual(
      a.badges.map((b) => b.id),
      ["greaser", "centreline"]
    );
  });
});

describe("the landing history", () => {
  it("reads the Career's and the Daily's landings, and the figures", () => {
    const text = JSON.stringify([
      landing({ kind: "career", level: "xw-10", td: { g: 1.1, sinkFpm: 120, centreM: 0.4, bounced: false } }),
      landing({ kind: "daily", day: "2026-12-13", rankingG: 1.21 }),
      { ...landing(), kind: "mystery" },
    ]);
    const h = parseHistory(text)!;
    assert.equal(h.length, 2);
    assert.equal(h[0].level, "xw-10");
    assert.deepEqual(h[0].td, { g: 1.1, sinkFpm: 120, centreM: 0.4, bounced: false });
    assert.equal(h[1].day, "2026-12-13");
    assert.equal(h[1].rankingG, 1.21);
  });
});
