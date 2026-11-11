// The user's Task Sharing procedures (components/tasksharing/procedures.ts)
// and history (history.ts): pure functions over the Airbus default.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { FlightPhase } from "../../data/tasksharing";
import { newRun, parseRuns, pct, serializeRuns, summarize, untouched, whenText } from "../tasksharing/history";
import {
  applyOverrides,
  changeCount,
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
    const now = new Date("2026-11-11T12:00:00Z");
    assert.equal(whenText("2026-11-11T08:00:00Z", new Date(now)), "today");
    assert.equal(whenText("2026-11-10T23:00:00Z", new Date(now)), "yesterday");
    assert.equal(whenText("2026-11-01T23:00:00Z", new Date(now)), "10 days ago");
    assert.equal(whenText("garbage", new Date(now)), "");
  });
});
