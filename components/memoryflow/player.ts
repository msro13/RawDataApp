// The playing of a memory item's flow (data/memoryFlows.ts): how it begins,
// then a step at a time, each long enough to see the control found, worked,
// and the aircraft answer. Goes on by itself, held, taken back or skipped.
// Pure, tested in components/__tests__/memoryFlow.test.ts.
import type { Craft, Flow, FlowStep } from "@/data/memoryFlows";
import { cardById, type CardActor, type CardStep, type MemoryCard } from "@/data/memoryitems";

export const CUE_S = 5; // how it begins, before the first step
export const DEED_S = 1.8; // into a step: the control is worked
const THEN_S = 1; // after it, the eye goes to what answers
const LEAST_S = 5.2;
const READ_S = 1.6; // more, for what is to be read or seen

// How long what a step does takes to be done: the hand moves its control in
// a moment, the flaps and the gear follow their levers, and the rest is the
// aircraft's answer, the step's `over`.
export const HAND_S: Partial<Record<keyof Craft, number>> = {
  thrust: 0.9, flaps: 0.5, gear: 0.45, speedbrake: 0.9, roll: 0.4, pull: 0.5, signs: 0.2, askid: 0.2, park: 0.3, mask: 0.6, pedals: 0.5,
};
export const CONF_S = 3.2;
export const GEAR_S = 4;
export const overOf = (step?: FlowStep) => step?.over ?? 2;
const DONE_S = 0.4; // then seen done, before the next
function movingS(step: FlowStep): number {
  const took = Object.entries(step.by ?? {}).map(([key, value]) => {
    if (typeof value !== "number") return 0;
    return key === "gear" ? GEAR_S : key === "flaps" ? CONF_S : (HAND_S[key as keyof Craft] ?? overOf(step));
  });
  return Math.max(0, ...took);
}

// `at` −1 is how it begins; `t`, s into the step.
export type Playing = { at: number; t: number; playing: boolean };
export const START: Playing = { at: -1, t: 0, playing: true };

export const thenS = DEED_S + THEN_S;

// Lines are read as they are looked at: a longer one takes longer. And it
// lasts until all it moves is there: the next step begins from where this
// one ends, so what was cut short would stay so (the gear in transit).
export function stepS(flow: Flow, at: number): number {
  const step = flow.steps[at];
  if (!step) return CUE_S;
  const { note } = lineOf(flow, step);
  const reading = note ? READ_S + Math.max(0, note.length - 40) * 0.03 : 0;
  const answering = step.then ? THEN_S + 0.8 + overOf(step) * 0.7 : overOf(step) * 0.5;
  return Math.max(LEAST_S, DEED_S + Math.max(reading, answering) + 1.4, DEED_S + movingS(step) + DONE_S);
}

export const lastOf = (flow: Flow) => flow.steps.length - 1;
export const isOver = (flow: Flow, p: Playing) => p.at === lastOf(flow) && p.t >= stepS(flow, p.at);

export function tick(flow: Flow, p: Playing, dt: number): Playing {
  if (!p.playing) return p;
  const whole = stepS(flow, p.at);
  const t = p.t + dt;
  if (t < whole) return { ...p, t };
  if (p.at < lastOf(flow)) return { at: p.at + 1, t: 0, playing: true };
  return { at: p.at, t: whole, playing: false };
}

// To another step, from its beginning.
export const goTo = (flow: Flow, p: Playing, at: number): Playing => ({ at: Math.max(-1, Math.min(lastOf(flow), at)), t: 0, playing: true });
// Held or let go; at its end, from the beginning again.
export const toggle = (flow: Flow, p: Playing): Playing => (isOver(flow, p) ? START : { ...p, playing: !p.playing });

// The card's line a step is.
export function lineOf(flow: Flow, step: FlowStep): CardStep & { when?: string; reference?: boolean; actor: CardActor } {
  const block = cardOf(flow).blocks[step.at[0]];
  const line = block.steps[step.at[1]];
  return { ...line, actor: step.actor ?? line.actor ?? "PF", when: block.when, reference: block.reference };
}

export function cardOf(flow: Flow): MemoryCard {
  const card = cardById(flow.card);
  if (!card) throw new Error(`no memory item ${flow.card}`);
  return card;
}
