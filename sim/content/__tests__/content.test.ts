// Tests for content conditions and validation. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { evaluate, variablesOf, type ConditionContext } from "../conditions";
import type { Checklist, Procedure } from "../schema";
import { validateChecklist, validateProcedure } from "../validate";

const ctx = (vars: Record<string, number | string | boolean>, extra: Partial<ConditionContext> = {}): ConditionContext => ({
  get: (v) => vars[v],
  happened: () => false,
  phase: "TAKEOFF",
  elapsedS: 0,
  ...extra,
});

describe("conditions", () => {
  it("compares variables and combines conditions", () => {
    const c = ctx({ "aircraft.casKt": 101, "controls.PED.FLAPS.LEVER": "1+F" });
    assert.ok(evaluate({ var: "aircraft.casKt", op: ">=", value: 100 }, c));
    assert.ok(!evaluate({ var: "aircraft.casKt", op: "<", value: 100 }, c));
    assert.ok(evaluate({ var: "controls.PED.FLAPS.LEVER", op: "==", value: "1+F" }, c));
    assert.ok(!evaluate({ var: "controls.PED.FLAPS.LEVER", op: ">", value: 1 }, c), "no ordering on strings");
    assert.ok(!evaluate({ var: "unknown", op: "!=", value: 0 }, c), "unknown variables are false");
    assert.ok(
      evaluate(
        { all: [{ phase: "TAKEOFF" }, { not: { var: "aircraft.casKt", op: "<", value: 80 } }] },
        c
      )
    );
    assert.ok(evaluate({ any: [{ phase: "CLIMB" }, { elapsedS: 0 }] }, c));
  });

  it("checks events and elapsed time", () => {
    const c = ctx({}, { happened: (e) => e === "atc.takeoff-clearance", elapsedS: 3 });
    assert.ok(evaluate({ event: "atc.takeoff-clearance" }, c));
    assert.ok(!evaluate({ elapsedS: 5 }, c));
  });

  it("lists the variables a condition reads", () => {
    assert.deepEqual(
      variablesOf({ all: [{ var: "a", op: ">", value: 1 }, { not: { var: "b", op: "==", value: true } }, { phase: "X" }] }),
      ["a", "b"]
    );
  });
});

const procedure: Procedure = {
  id: "takeoff",
  title: "Takeoff",
  ref: "PRO-NOR-SOP-12",
  phase: "TAKEOFF",
  steps: [
    {
      id: "thr",
      ref: "PRO-NOR-SOP-12 P1",
      actor: "PF",
      kind: "action",
      item: "THRUST LEVERS",
      value: "FLX",
      effects: [{ set: "PED.ENG.THR_LEVERS", to: "FLX" }],
    },
    {
      id: "100kt",
      ref: "PRO-NOR-SOP-12 P2",
      actor: "PM",
      kind: "callout",
      item: "ONE HUNDRED KNOTS",
      when: { var: "aircraft.casKt", op: ">=", value: 100 },
      say: { text: "One hundred knots" },
    },
  ],
};

describe("validation", () => {
  it("accepts well-formed content", () => {
    assert.deepEqual(validateProcedure(procedure), []);
  });

  it("reports every problem in a procedure", () => {
    const bad: Procedure = {
      ...procedure,
      steps: [
        { ...procedure.steps[0], ref: "", effects: [{ set: "thrust levers", to: "FLX" }] },
        { ...procedure.steps[1], id: "thr", say: undefined, when: { var: "x", op: "=>" as "==", value: 1 } },
      ],
    };
    const problems = validateProcedure(bad);
    assert.equal(problems.length, 5, problems.join("\n"));
    assert.ok(problems.some((p) => p.includes("missing ref")));
    assert.ok(problems.some((p) => p.includes("control id")));
    assert.ok(problems.some((p) => p.includes("duplicate id")));
    assert.ok(problems.some((p) => p.includes('needs "say"')));
    assert.ok(problems.some((p) => p.includes("unknown comparison")));
  });

  it("checks checklists", () => {
    const cl: Checklist = {
      id: "before-start",
      title: "Before start",
      ref: "QRH NC",
      items: [
        { challenge: "PARKING BRAKE", response: "ON", readBy: "PM", answeredBy: "CM1", ref: "QRH NC" },
        { challenge: "BEACON", response: "", readBy: "PM", answeredBy: "XX" as "PF", ref: "" },
      ],
    };
    assert.equal(validateChecklist(cl).length, 3);
  });
});
