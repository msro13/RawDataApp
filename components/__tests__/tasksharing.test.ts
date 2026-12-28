// The user's Task Sharing procedures (components/tasksharing/procedures.ts),
// history (history.ts), the quiz's choice of questions (deck.ts) and its
// flags (flags.ts): pure functions over the Airbus default.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { flightPhases, type FlightPhase } from "../../data/tasksharing";
import { EMPTY_MEMORY, forgetMiss, noteAnswer, parseMemory, pickQuiz, QUIZ_LENGTH, serializeMemory, toReview, type QuizMemory } from "../tasksharing/deck";
import { airlineChoices, flagLines, flagStatus, MAX_FLAGS, NOTE_MAX, parseFlags, serializeFlags, withFlag } from "../tasksharing/flags";
import { newRun, parseRuns, pct, serializeRuns, summarize, untouched, whenText } from "../tasksharing/history";
import {
  applyOverrides,
  changeCount,
  defaultRoleOf,
  EMPTY_OVERRIDES,
  isDefault,
  parseOverrides,
  quizItems,
  roleOptions,
  withAdded,
  withItemDeleted,
  withItemRestored,
  withPhaseDeleted,
  withPhaseReset,
  withPhaseRestored,
  withRole,
} from "../tasksharing/procedures";

const BASE: FlightPhase[] = [
  {
    id: "p1",
    name: "Taxi",
    icon: "x",
    sections: [
      {
        id: "s1",
        title: "Taxi",
        roleLabeling: "CM1_CM2",
        items: [
          { id: "a", action: "PARKING BRAKE", value: "OFF", role: "CM1" },
          { id: "b", action: "FLAPS", value: "SET", role: "CM2" },
          { id: "c", action: "FLIGHT CONTROLS", value: "CHECK", role: "BOTH" },
        ],
      },
    ],
  },
  {
    id: "p2",
    name: "Climb",
    icon: "x",
    sections: [{ id: "s2", title: "Climb", roleLabeling: "PF_PM", items: [{ id: "d", action: "CLIMB THRUST", value: "SET", role: "PF" }] }],
  },
];
const item = (id: string) => BASE.flatMap((p) => p.sections.flatMap((s) => s.items)).find((i) => i.id === id)!;

describe("procedures", () => {
  it("the default passes through unchanged", () => {
    const { phases, deleted } = applyOverrides(BASE, EMPTY_OVERRIDES);
    assert.deepEqual(phases, BASE);
    assert.equal(deleted.length, 0);
    assert.ok(isDefault(EMPTY_OVERRIDES));
    assert.equal(changeCount(EMPTY_OVERRIDES), 0);
  });

  it("changes a role, marks it, and drops the change back at the default", () => {
    let o = withRole(EMPTY_OVERRIDES, item("a"), "CM1", "CM2");
    let [p1] = applyOverrides(BASE, o).phases;
    assert.deepEqual(p1.sections[0].items[0], { ...item("a"), role: "CM2", custom: "role" });
    assert.equal(changeCount(o, BASE[0]), 1);
    assert.equal(changeCount(o, BASE[1]), 0);
    o = withRole(o, item("a"), "CM1", "CM1");
    assert.ok(isDefault(o));
  });

  it("deletes and restores an item; the editor still sees it", () => {
    const o = withItemDeleted(EMPTY_OVERRIDES, item("b"));
    assert.deepEqual(applyOverrides(BASE, o).phases[0].sections[0].items.map((i) => i.id), ["a", "c"]);
    const shown = applyOverrides(BASE, o, true).phases[0].sections[0].items;
    assert.deepEqual(shown.map((i) => [i.id, !!i.deleted]), [["a", false], ["b", true], ["c", false]]);
    assert.equal(withItemDeleted(o, item("b")), o); // twice is once
    assert.ok(isDefault(withItemRestored(o, "b")));
  });

  it("adds items at the start of a section and after an item, and deletes an added one", () => {
    let o = withAdded(EMPTY_OVERRIDES, { sectionId: "s1", after: "a", action: "TAXI LIGHT", value: "ON", role: "CM1" });
    o = withAdded(o, { sectionId: "s1", after: null, action: "BRIEFING", value: "CONFIRM", role: "BOTH", condition: "If changed" });
    const items = applyOverrides(BASE, o).phases[0].sections[0].items;
    assert.deepEqual(items.map((i) => i.action), ["BRIEFING", "PARKING BRAKE", "TAXI LIGHT", "FLAPS", "FLIGHT CONTROLS"]);
    assert.equal(items[0].custom, "added");
    assert.equal(items[0].condition, "If changed");
    // An added item follows its anchor even once the anchor is deleted.
    const o2 = withItemDeleted(o, item("a"));
    assert.deepEqual(applyOverrides(BASE, o2).phases[0].sections[0].items.map((i) => i.action), ["BRIEFING", "TAXI LIGHT", "FLAPS", "FLIGHT CONTROLS"]);
    // Its role can change, and deleting it drops it.
    const added = items[2];
    assert.equal(applyOverrides(BASE, withRole(o, added, added.role, "CM2")).phases[0].sections[0].items[2].role, "CM2");
    assert.equal(withItemDeleted(o, added).added.length, 1);
  });

  it("deletes, restores and resets a phase", () => {
    let o = withPhaseDeleted(EMPTY_OVERRIDES, "p2");
    const applied = applyOverrides(BASE, o);
    assert.deepEqual(applied.phases.map((p) => p.id), ["p1"]);
    assert.deepEqual(applied.deleted.map((p) => p.id), ["p2"]);
    assert.ok(isDefault(withPhaseRestored(o, "p2")));
    o = withRole(o, item("a"), "CM1", "BOTH");
    o = withAdded(o, { sectionId: "s2", after: null, action: "X", value: "", role: "PM" });
    const reset = withPhaseReset(o, BASE[1]);
    assert.deepEqual(reset.deletedPhases, []);
    assert.equal(reset.added.length, 0);
    assert.deepEqual(reset.roles, { a: "BOTH" }); // the other phase keeps its change
  });

  it("survives the round trip through text, and drops what is malformed", () => {
    let o = withAdded(EMPTY_OVERRIDES, { sectionId: "s1", after: "a", action: "TAXI LIGHT", value: "ON", role: "CM1" });
    o = withRole(o, item("b"), "CM2", "CM1");
    o = withItemDeleted(o, item("c"));
    o = withPhaseDeleted(o, "p2");
    assert.deepEqual(parseOverrides(JSON.stringify(o)), o);
    assert.equal(parseOverrides(null), null);
    assert.equal(parseOverrides("not json"), null);
    assert.equal(parseOverrides(JSON.stringify({ v: 2 })), null);
    const loose = parseOverrides(JSON.stringify({ v: 1, roles: { a: "CAPT", b: "CM1" }, added: [{ id: "u", sectionId: "s1", action: "   ", role: "CM1" }, 3] }));
    assert.deepEqual(loose, { v: 1, roles: { b: "CM1" }, deletedItems: [], deletedPhases: [], added: [] });
  });

  it("quiz items leave out shared and deleted items", () => {
    const o = withItemDeleted(EMPTY_OVERRIDES, item("d"));
    assert.deepEqual(quizItems(applyOverrides(BASE, o).phases).map((i) => i.id), ["a", "b"]);
    assert.deepEqual(roleOptions("CM1_CM2"), ["CM1", "BOTH", "CM2"]);
    assert.deepEqual(roleOptions("PF_PM"), ["PF", "BOTH", "PM"]);
  });
});

describe("history", () => {
  it("summarises runs per kind and phase, and finds untouched phases", () => {
    const runs = [
      newRun({ kind: "practice", phaseId: "p1", correct: 2, answered: 3, total: 3, durationS: 40 }),
      newRun({ kind: "practice", phaseId: "p1", correct: 3, answered: 3, total: 3, durationS: 30 }),
      newRun({ kind: "quiz", phaseId: null, correct: 3, answered: 4, total: 4, durationS: 60 }),
    ];
    assert.equal(pct(runs[0]), 67);
    assert.deepEqual(summarize(runs, "practice", "p1"), { count: 2, bestPct: 100, lastPct: 100, lastAt: runs[1].at });
    assert.equal(summarize(runs, "quiz", "p1"), null);
    assert.equal(summarize(runs, "quiz", null)?.lastPct, 75);
    assert.deepEqual(untouched(runs, BASE).map((p) => p.id), ["p2"]);
    assert.deepEqual(parseRuns(serializeRuns(runs)), runs);
    assert.equal(parseRuns("{}"), null);
  });

  it("says when a run was", () => {
    const now = new Date("2026-11-11T12:00:00");
    assert.equal(whenText("2026-11-11T08:00:00", now), "today");
    assert.equal(whenText("2026-11-10T23:00:00", now), "yesterday");
    assert.equal(whenText("2026-11-01T23:00:00", now), "10 days ago");
    assert.equal(whenText("garbage", now), "");
    assert.equal(now.getHours(), 12);
    // Sunday was a 23-hour day in Europe/Paris.
    assert.equal(whenText("2026-03-29T12:00:00", new Date("2026-03-30T12:00:00")), "yesterday");
  });
});

// A repeatable random sequence (mulberry32), so a failure can be replayed.
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A bank as large as the Airbus default's quiz.
const BANK = quizItems(flightPhases);
const idsOf = (items: { id: string }[]) => items.map((i) => i.id);

// A quiz answered: `wrong` lists the IDs answered wrong, the rest right.
function answer(m: QuizMemory, items: { id: string }[], wrong: Set<string> = new Set()): QuizMemory {
  return items.reduce((acc, i) => noteAnswer(acc, i.id, !wrong.has(i.id)), m);
}

describe("the quiz's questions", () => {
  it("the bank is the size the user saw, and its IDs are unique", () => {
    assert.equal(BANK.length, 274);
    assert.equal(new Set(idsOf(BANK)).size, BANK.length);
  });

  it("asks ten different questions from the bank", () => {
    const { items, review } = pickQuiz(BANK, EMPTY_MEMORY, QUIZ_LENGTH, seeded(1));
    assert.equal(items.length, 10);
    assert.equal(new Set(idsOf(items)).size, 10);
    assert.ok(items.every((i) => BANK.includes(i)));
    assert.deepEqual(review, []);
    // Another draw, another quiz.
    const other = pickQuiz(BANK, EMPTY_MEMORY, QUIZ_LENGTH, seeded(2)).items;
    assert.notDeepEqual(idsOf(other).sort(), idsOf(items).sort());
  });

  it("brings back every question missed, until it is answered right once", () => {
    const random = seeded(3);
    const first = pickQuiz(BANK, EMPTY_MEMORY, QUIZ_LENGTH, random).items;
    const wrong = new Set(idsOf(first).slice(0, 4));
    let m = answer(EMPTY_MEMORY, first, wrong);
    assert.deepEqual(new Set(m.missed), wrong);

    // The next quiz: the four missed, and six new ones.
    const second = pickQuiz(BANK, m, QUIZ_LENGTH, random);
    assert.equal(second.items.length, 10);
    assert.deepEqual(new Set(second.review), wrong);
    assert.ok([...wrong].every((id) => idsOf(second.items).includes(id)));
    const fresh = second.items.filter((i) => !wrong.has(i.id));
    assert.equal(fresh.length, 6);
    assert.ok(fresh.every((i) => !idsOf(first).includes(i.id)), "the new ones were not asked before");

    // Three of the four right, one wrong again: only that one comes back.
    const still = [...wrong][0];
    m = answer(m, second.items, new Set([still]));
    assert.deepEqual(m.missed, [still]);
    const third = pickQuiz(BANK, m, QUIZ_LENGTH, random);
    assert.deepEqual(third.review, [still]);
    assert.ok(idsOf(third.items).includes(still));
  });

  it("asks only missed questions when ten or more are waiting, the longest waiting first", () => {
    const random = seeded(4);
    // Every answer wrong in a quiz: the next is the same ten again.
    const first = pickQuiz(BANK, EMPTY_MEMORY, QUIZ_LENGTH, random).items;
    let m = answer(EMPTY_MEMORY, first, new Set(idsOf(first)));
    assert.deepEqual(new Set(idsOf(pickQuiz(BANK, m, QUIZ_LENGTH, random).items)), new Set(idsOf(first)));
    // Twenty waiting (missed in a phase quiz or two): the ten missed first.
    const twenty = BANK.slice(0, 20);
    m = answer(EMPTY_MEMORY, twenty, new Set(idsOf(twenty)));
    assert.equal(toReview(BANK, m).length, 20);
    const next = pickQuiz(BANK, m, QUIZ_LENGTH, random);
    assert.equal(next.review.length, 10);
    assert.deepEqual(new Set(idsOf(next.items)), new Set(idsOf(twenty.slice(0, 10))));
  });

  it("covers the whole bank before any question repeats", () => {
    const random = seeded(5);
    let m = EMPTY_MEMORY;
    const seen = new Set<string>();
    const rounds = Math.floor(BANK.length / QUIZ_LENGTH); // 27 quizzes of new questions
    for (let q = 0; q < rounds; q++) {
      const quiz = pickQuiz(BANK, m, QUIZ_LENGTH, random);
      for (const i of quiz.items) {
        assert.ok(!seen.has(i.id), `quiz ${q + 1} repeats ${i.id}`);
        seen.add(i.id);
      }
      m = answer(m, quiz.items);
    }
    // The 28th: the last four never asked, and six asked longest ago.
    const last = pickQuiz(BANK, m, QUIZ_LENGTH, random).items;
    const unasked = BANK.filter((i) => !seen.has(i.id));
    assert.equal(unasked.length, 4);
    assert.ok(unasked.every((i) => idsOf(last).includes(i.id)));
    const older = new Set(m.asked.slice(0, Math.ceil(m.asked.length / 2)));
    assert.ok(last.filter((i) => seen.has(i.id)).every((i) => older.has(i.id)), "repeats come from the older half");
    assert.equal(last.length, 10);
  });

  it("keeps a phase quiz to its phase, all of it when it has fewer than ten", () => {
    const small = quizItems(BASE); // three questions over two phases
    const quiz = pickQuiz(small, EMPTY_MEMORY, QUIZ_LENGTH, seeded(6));
    assert.deepEqual(idsOf(quiz.items).sort(), ["a", "b", "d"]);
    // A miss in another phase does not come into this one's quiz.
    const m = noteAnswer(EMPTY_MEMORY, "zz-elsewhere", false);
    assert.deepEqual(pickQuiz(small, m, QUIZ_LENGTH, seeded(7)).review, []);
  });

  it("leaves out a missed question that is no longer in the procedures", () => {
    const m = noteAnswer(noteAnswer(EMPTY_MEMORY, "gone", false), BANK[0].id, false);
    assert.deepEqual(idsOf(toReview(BANK, m)), [BANK[0].id]);
    assert.deepEqual(pickQuiz(BANK, m, QUIZ_LENGTH, seeded(8)).review, [BANK[0].id]);
  });

  it("survives the round trip through text, and drops what is malformed", () => {
    const m = answer(EMPTY_MEMORY, BANK.slice(0, 5), new Set([BANK[1].id]));
    assert.deepEqual(parseMemory(serializeMemory(m)), m);
    assert.equal(parseMemory(null), null);
    assert.equal(parseMemory("not json"), null);
    assert.equal(parseMemory('{"v":2}'), null);
    assert.deepEqual(parseMemory('{"v":1,"asked":["a",3,"a",""],"missed":"x"}'), { asked: ["a"], missed: [] });
  });
});

describe("the quiz's flags", () => {
  const q = (id: string) => quizItems(BASE).find((i) => i.id === id)!;
  const AT = new Date("2026-11-20T15:00:00Z");

  it("a question flagged as possibly incorrect: kept with the note, once a question, the newest last", () => {
    let flags = withFlag([], q("a"), "  CM2 does it in the FCOM  ", AT);
    assert.deepEqual(flags, [
      { at: AT.toISOString(), id: "a", phase: "Taxi", section: "Taxi", action: "PARKING BRAKE", value: "OFF", answer: "CM1", note: "CM2 does it in the FCOM" },
    ]);
    flags = withFlag(flags, q("d"), "", AT);
    flags = withFlag(flags, q("a"), "x".repeat(NOTE_MAX + 50), AT); // flagged again: replaces the first
    assert.deepEqual(
      flags.map((f) => f.id),
      ["d", "a"]
    );
    assert.equal(flags[1].note.length, NOTE_MAX);
    // Only the newest are kept.
    let many: ReturnType<typeof withFlag> = [];
    for (let k = 0; k < MAX_FLAGS + 5; k++) many = withFlag(many, { ...q("a"), id: `i${k}` }, "", AT);
    assert.equal(many.length, MAX_FLAGS);
    assert.equal(many[0].id, "i5");
  });

  it("survive the round trip through text, and drop what is malformed", () => {
    const flags = withFlag(withFlag([], q("a"), "note", AT), q("d"), "", AT);
    assert.deepEqual(parseFlags(serializeFlags(flags)), flags);
    assert.equal(parseFlags(null), null);
    assert.equal(parseFlags("not json"), null);
    assert.equal(parseFlags('{"v":2,"flags":[]}'), null);
    assert.deepEqual(parseFlags(JSON.stringify({ v: 1, flags: [{ id: "x", at: "t", answer: "FO" }, flags[0]] })), [flags[0]]);
  });

  it("go into the feedback email as lines: the question, the app's answer, the note", () => {
    const flags = withFlag(withFlag([], q("a"), "CM2 in my FCOM", AT), q("d"), "", AT);
    assert.deepEqual(flagLines(flags), [
      "- Taxi / Taxi: PARKING BRAKE OFF (the app says CM1; a)",
      '  "CM2 in my FCOM"',
      "- Climb / Climb: CLIMB THRUST SET (the app says PF; d)",
    ]);
  });

  it("a flagged question's miss is forgotten, and it stays asked", () => {
    const m = noteAnswer(noteAnswer(EMPTY_MEMORY, "a", false), "b", false);
    assert.deepEqual(forgetMiss(m, "a"), { asked: ["a", "b"], missed: ["b"] });
  });

  it("different in the tester's airline: the quiz asks it their way, or no longer when both pilots do it", () => {
    assert.deepEqual(airlineChoices("CM1_CM2", "CM1"), ["CM2", "BOTH"]);
    assert.deepEqual(airlineChoices("PF_PM", "PM"), ["PF", "BOTH"]);
    assert.equal(defaultRoleOf(BASE, "a"), "CM1");
    assert.equal(defaultRoleOf(BASE, "nope"), undefined);
    const mine = withRole(EMPTY_OVERRIDES, q("a"), defaultRoleOf(BASE, "a")!, "CM2");
    const asked = quizItems(applyOverrides(BASE, mine).phases).find((i) => i.id === "a")!;
    assert.equal(asked.role, "CM2");
    const both = withRole(EMPTY_OVERRIDES, q("a"), "CM1", "BOTH");
    assert.equal(
      quizItems(applyOverrides(BASE, both).phases).some((i) => i.id === "a"),
      false
    );
    // Flagged again with the Airbus answer, the change goes.
    const back = withRole(mine, { ...asked }, "CM1", "CM1");
    assert.ok(isDefault(back));
    assert.match(flagStatus({ kind: "airline", role: "CM2" }), /CM2 in your airline/);
    assert.match(flagStatus({ kind: "airline", role: "BOTH" }), /not asked again/);
    assert.match(flagStatus({ kind: "incorrect" }), /next feedback/);
  });
});
