// The memory-item flashcards (data/memoryitems.ts) and the debrief's cards
// (components/flashcards/debriefCards.ts).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cardById, cardDrills, cardOfDrill, MEMORY_CARDS, stepCount } from "../../data/memoryitems";
import { debriefCards, headlineOf, scoreTone, splitLabel } from "../flashcards/debriefCards";
import { DRILLS } from "../../sim/failures/catalog";
import { FAILURE_IDS } from "../../sim/failures/types";

describe("memory-item cards", () => {
  it("has one card a procedure, each with its items", () => {
    const ids = MEMORY_CARDS.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const c of MEMORY_CARDS) {
      assert.ok(stepCount(c) > 0, c.id);
      assert.ok(c.ref.length > 0, c.id);
      assert.ok(c.hear?.length || c.see?.length, `${c.id}: something to recognise it by`);
      for (const b of c.blocks) for (const s of b.steps) assert.ok(s.item && s.action, `${c.id}: ${s.item}`);
    }
  });

  it("puts every drill in the catalog on exactly one card", () => {
    for (const id of FAILURE_IDS) {
      const on = MEMORY_CARDS.filter((c) => c.drills.includes(id));
      assert.equal(on.length, 1, id);
      assert.ok(cardDrills(on[0]).includes(id));
      assert.equal(cardOfDrill(id), on[0]);
    }
  });

  it("offers only the drills the catalog has", () => {
    const egpws = cardById("egpws-warning")!;
    assert.deepEqual(
      cardDrills(egpws),
      egpws.drills.filter((d) => (FAILURE_IDS as readonly string[]).includes(d))
    );
    assert.deepEqual(cardDrills(cardById("stall-liftoff")!), []);
  });

  it("keeps the QRH's order: windshear's TOGA before the SRS, EGPWS's AP off first", () => {
    const ws = cardById("windshear")!.blocks.find((b) => b.when?.startsWith("Airborne"))!.steps.map((s) => s.item);
    assert.deepEqual(ws, ["THR LEVERS AT TOGA", "AP (if engaged)", "SRS ORDERS"]);
    assert.equal(cardById("egpws-warning")!.blocks[0].steps[0].item, "AP");
    const emer = cardById("emer-descent")!.blocks[0].steps.map((s) => s.item);
    assert.equal(emer[0], "CREW OXY MASKS");
    assert.equal(emer[emer.length - 1], "SPD BRK");
  });
});

describe("debrief cards", () => {
  it("splits a report row into the QRH's item and action, or the callout", () => {
    assert.deepEqual(splitLabel("THR LEVERS AT TOGA .... SET OR CONFIRM"), {
      callout: false,
      item: "THR LEVERS AT TOGA",
      action: "SET OR CONFIRM",
    });
    assert.deepEqual(splitLabel('"WINDSHEAR TOGA"'), { callout: true, item: "Callout", action: "WINDSHEAR TOGA" });
    assert.deepEqual(splitLabel("Lowest height"), { callout: false, item: "Lowest height", action: "" });
  });

  it("names each verdict", () => {
    assert.equal(headlineOf({ verdict: "good", value: "1.2 s" }), "Well done");
    assert.equal(headlineOf({ verdict: "fair", value: "6.0 s" }), "Could be better");
    assert.equal(headlineOf({ verdict: "poor", value: "not set" }), "Missed");
    assert.equal(headlineOf({ verdict: "poor", value: "disconnected" }), "Not right");
    assert.equal(headlineOf({ verdict: "info", value: "not checked" }), "Not scored");
  });

  it("deals a summary, a card an item, then the procedure", () => {
    const report = {
      failure: "WINDSHEAR",
      title: DRILLS.WINDSHEAR.title,
      score: 82,
      grade: "Good",
      crashed: false,
      items: [
        { label: '"WINDSHEAR TOGA"', value: "2.1 s", verdict: "good" as const, lost: 0, ref: "PRO-NOR-SOP-90 p.583" },
        { label: "THR LEVERS AT TOGA .... SET OR CONFIRM", value: "5.0 s", verdict: "fair" as const, lost: 7.6 },
        { label: "AP .... KEEP ON", value: "disconnected", verdict: "poor" as const, lost: 10 },
        { label: "FLIGHT PATH AND SPEED .... CLOSELY MONITOR", value: "not checked", verdict: "info" as const, lost: 0 },
      ],
    };
    const cards = debriefCards(report);
    assert.equal(cards.length, 1 + 4 + 1);
    const s = cards[0];
    assert.equal(s.kind, "summary");
    if (s.kind === "summary") {
      assert.deepEqual(s.tally, { good: 1, fair: 1, poor: 1 });
      assert.deepEqual(s.verdicts, ["good", "fair", "poor", "info"]);
    }
    const toga = cards[2];
    assert.equal(toga.kind, "item");
    if (toga.kind === "item") {
      assert.equal(toga.n, 2);
      assert.equal(toga.item, "THR LEVERS AT TOGA");
      assert.equal(toga.lost, 8);
    }
    const last = cards[cards.length - 1];
    assert.equal(last.kind, "procedure");
    if (last.kind === "procedure") assert.equal(last.card.id, "windshear");
  });

  it("leaves the procedure out for a drill without a card", () => {
    const cards = debriefCards({ failure: "NOPE", title: "X", score: 0, grade: "Unsafe", crashed: true, items: [] });
    assert.deepEqual(
      cards.map((c) => c.kind),
      ["summary"]
    );
    assert.equal(scoreTone(90, true), "poor");
    assert.equal(scoreTone(90, false), "good");
    assert.equal(scoreTone(50, false), "fair");
  });
});
