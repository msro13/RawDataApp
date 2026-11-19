// Checks the memory items as the pilot flies them. Each item is a content
// condition (sim/content/schema.ts) over a flat set of variables the game
// gives at each step, evaluated with sim/content/conditions.ts:
//   reach    done the first time it holds after the alert; timed from the
//            alert (an item done counts even if undone later: TOGA turns
//            the FDs back on, as on the aircraft);
//   keep     must hold from the alert until the window closes (for
//            example no configuration change until out of the windshear);
//   measure  scored from the run's own figures (assess.ts);
//   info     shown in the debrief, not scored (monitoring, ATC).
// An item may apply only to some situations (AP KEEP ON with the AP
// engaged): `applies` is evaluated at the alert.
import { evaluate, type Value } from "../content/conditions";
import type { Condition } from "../content/schema";

export type ItemKind = "reach" | "keep" | "measure" | "info";

export type ItemSpec = {
  id: string;
  item: string; // as the QRH prints it, for example "THR LEVERS"
  value: string; // "TOGA"
  actor: "PF" | "PM";
  ref: string;
  kind: ItemKind;
  expect?: Condition;
  applies?: Condition;
  goodS?: number; // reach: done within this long after the alert is good
  fairS?: number; // and within this long fair
  points?: number; // what the item is worth
};

export type ItemState = { applies: boolean; doneT: number | null; broken: boolean };
export type Vars = Record<string, Value>;

// A condition's context: the variables, and the events (callout chips
// tapped) since the alert.
const context = (vars: Vars, events: readonly string[], elapsedS: number) => ({
  get: (name: string) => vars[name],
  happened: (type: string) => events.includes(type),
  phase: "",
  elapsedS,
});

// The items as the alert comes: which apply.
export function itemsAtOnset(specs: readonly ItemSpec[], vars: Vars): Record<string, ItemState> {
  const out: Record<string, ItemState> = {};
  for (const sp of specs) {
    const applies = sp.applies ? evaluate(sp.applies, context(vars, [], 0)) : true;
    out[sp.id] = { applies, doneT: null, broken: false };
  }
  return out;
}

// One step: the reach items done now, the keep items broken now (while
// their window is open).
export function itemsStep(
  specs: readonly ItemSpec[],
  states: Record<string, ItemState>,
  vars: Vars,
  events: readonly string[],
  sinceOnsetS: number,
  keepWindowOpen: boolean
): Record<string, ItemState> {
  let out = states;
  const ctx = context(vars, events, sinceOnsetS);
  for (const sp of specs) {
    const st = states[sp.id];
    if (!st || !st.applies || !sp.expect) continue;
    if (sp.kind === "reach" && st.doneT === null && evaluate(sp.expect, ctx)) {
      out = { ...out, [sp.id]: { ...st, doneT: sinceOnsetS } };
    } else if (sp.kind === "keep" && keepWindowOpen && !st.broken && !evaluate(sp.expect, ctx)) {
      out = { ...out, [sp.id]: { ...st, broken: true } };
    }
  }
  return out;
}
